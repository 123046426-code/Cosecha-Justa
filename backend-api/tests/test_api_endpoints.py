import unittest
import os
import httpx

BASE_URL = os.environ.get("COSECHA_API_TEST_URL", "http://127.0.0.1:8000/api/v1")

class TestCosechaJustaAPI(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = httpx.Client(base_url=BASE_URL, timeout=10.0)

    @classmethod
    def tearDownClass(cls):
        cls.client.close()

    def test_01_health_and_docs(self):
        """Verifica que la documentación OpenAPI y Swagger responden con 200"""
        res = httpx.get("http://127.0.0.1:8000/docs", timeout=5.0)
        self.assertEqual(res.status_code, 200)

    def test_02_login_admin(self):
        """Autenticación exitosa del Administrador (Rol 1)"""
        res = self.client.post("/auth/login", json={
            "correo": "admin@cosechajusta.upq.edu.mx",
            "contrasena": "Admin1234*"
        })
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("access_token", data)
        self.assertEqual(data["role_id"], 1)

    def test_03_login_productor(self):
        """Autenticación exitosa del Productor (Rol 2)"""
        res = self.client.post("/auth/login", json={
            "correo": "productor@cosechajusta.upq.edu.mx",
            "contrasena": "Productor1234*"
        })
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("access_token", data)
        self.assertEqual(data["role_id"], 2)

    def test_04_login_consumidor(self):
        """Autenticación exitosa del Consumidor (Rol 3)"""
        res = self.client.post("/auth/login", json={
            "correo": "consumidor@cosechajusta.upq.edu.mx",
            "contrasena": "Consumidor1234*"
        })
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("access_token", data)
        self.assertEqual(data["role_id"], 3)

    def test_05_login_invalid_password(self):
        """Rechazo con 401 para credenciales incorrectas"""
        res = self.client.post("/auth/login", json={
            "correo": "admin@cosechajusta.upq.edu.mx",
            "contrasena": "PasswordErroneo999"
        })
        self.assertEqual(res.status_code, 401)

    def test_06_public_catalogs(self):
        """Consulta pública de catálogos base (categorías y unidades)"""
        res_cat = self.client.get("/catalogs/categories")
        self.assertEqual(res_cat.status_code, 200)
        cats = res_cat.json()
        self.assertIsInstance(cats, list)
        self.assertGreater(len(cats), 0)

        res_units = self.client.get("/catalogs/measurement-units")
        self.assertEqual(res_units.status_code, 200)
        units = res_units.json()
        self.assertIsInstance(units, list)
        self.assertGreater(len(units), 0)

    def test_07_public_products(self):
        """Consulta y filtrado público de productos en catálogo"""
        res = self.client.get("/products")
        self.assertEqual(res.status_code, 200)
        prods = res.json()
        self.assertIsInstance(prods, list)

        # Filtrar por sector agrícola
        res_sec = self.client.get("/products?sector=agricola")
        self.assertEqual(res_sec.status_code, 200)

    def test_08_admin_dashboard_metrics(self):
        """Acceso a métricas administrativas con token Bearer"""
        # Login admin
        token = self.client.post("/auth/login", json={
            "correo": "admin@cosechajusta.upq.edu.mx",
            "contrasena": "Admin1234*"
        }).json()["access_token"]

        headers = {"Authorization": f"Bearer {token}"}
        res = self.client.get("/admin/dashboard", headers=headers)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("total_usuarios", data)
        self.assertIn("total_productores", data)
        self.assertIn("total_productos_activos", data)

    def test_09_admin_orders_and_reports(self):
        """Acceso a lista global de pedidos y reportes consolidados"""
        token = self.client.post("/auth/login", json={
            "correo": "admin@cosechajusta.upq.edu.mx",
            "contrasena": "Admin1234*"
        }).json()["access_token"]

        headers = {"Authorization": f"Bearer {token}"}
        # Pedidos
        res_ord = self.client.get("/admin/orders", headers=headers)
        self.assertEqual(res_ord.status_code, 200)
        self.assertIsInstance(res_ord.json(), list)

        # Reporte de ventas
        res_rep = self.client.get("/admin/reports/sales", headers=headers)
        self.assertEqual(res_rep.status_code, 200)
        rep = res_rep.json()
        self.assertIn("monto_total_ventas", rep)
        self.assertIn("ticket_promedio", rep)

    def test_10_rbac_access_control(self):
        """Control de acceso RBAC: Consumidor no puede acceder al panel administrativo"""
        token_cons = self.client.post("/auth/login", json={
            "correo": "consumidor@cosechajusta.upq.edu.mx",
            "contrasena": "Consumidor1234*"
        }).json()["access_token"]

        headers = {"Authorization": f"Bearer {token_cons}"}
        res = self.client.get("/admin/dashboard", headers=headers)
        self.assertEqual(res.status_code, 403)

    def test_11_admin_crud_categories(self):
        """Creación, edición y desactivación lógica (soft delete) de categorías por el Administrador"""
        import uuid
        uid = uuid.uuid4().hex[:6]
        token = self.client.post("/auth/login", json={
            "correo": "admin@cosechajusta.upq.edu.mx",
            "contrasena": "Admin1234*"
        }).json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Crear
        res_create = self.client.post("/admin/categories", json={
            "nombre": f"Semillas {uid}",
            "tipo_sector": "agricola",
            "activa": True
        }, headers=headers)
        self.assertEqual(res_create.status_code, 201)
        cat_id = res_create.json()["id_categoria"]

        # Editar
        res_update = self.client.patch(f"/admin/categories/{cat_id}", json={
            "nombre": f"Semillas Cert {uid}",
            "tipo_sector": "agricola"
        }, headers=headers)
        self.assertEqual(res_update.status_code, 200)
        self.assertEqual(res_update.json()["nombre"], f"Semillas Cert {uid}")

        # Soft Delete (desactivar)
        res_toggle = self.client.patch(f"/admin/categories/{cat_id}", json={
            "activa": False
        }, headers=headers)
        self.assertEqual(res_toggle.status_code, 200)
        self.assertEqual(res_toggle.json()["activa"], False)

    def test_12_admin_crud_users(self):
        """Creación, edición y desactivación lógica (soft delete) de usuarios"""
        import uuid
        uid = uuid.uuid4().hex[:6]
        token = self.client.post("/auth/login", json={
            "correo": "admin@cosechajusta.upq.edu.mx",
            "contrasena": "Admin1234*"
        }).json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Crear
        res_create = self.client.post("/admin/users", json={
            "nombre": "Operador",
            "apellidos": "Prueba",
            "correo": f"operador.{uid}@cosechajusta.upq.edu.mx",
            "telefono": "4429998877",
            "id_rol": 1,
            "contrasena": "TempPass123*"
        }, headers=headers)
        self.assertEqual(res_create.status_code, 201)
        user_id = res_create.json()["id_usuario"]

        # Editar
        res_update = self.client.patch(f"/admin/users/{user_id}", json={
            "nombre": "Operador Modificado",
            "telefono": "4421112233"
        }, headers=headers)
        self.assertEqual(res_update.status_code, 200)
        self.assertEqual(res_update.json()["nombre"], "Operador Modificado")

        # Soft delete (desactivar usuario)
        res_toggle = self.client.patch(f"/admin/users/{user_id}/status?activo=false", headers=headers)
        self.assertEqual(res_toggle.status_code, 200)

    def test_13_admin_update_producer(self):
        """Edición de expediente de productor por el Administrador"""
        token = self.client.post("/auth/login", json={
            "correo": "admin@cosechajusta.upq.edu.mx",
            "contrasena": "Admin1234*"
        }).json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        res = self.client.patch("/admin/producers/1", json={
            "descripcion": "Huerto certificado agroecológico de alta calidad."
        }, headers=headers)
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["descripcion"], "Huerto certificado agroecológico de alta calidad.")

if __name__ == "__main__":
    unittest.main()

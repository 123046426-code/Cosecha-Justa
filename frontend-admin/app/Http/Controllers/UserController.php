<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Services\FastApiClient;

class UserController extends Controller
{
    protected FastApiClient $api;

    public function __construct(FastApiClient $api)
    {
        $this->api = $api;
    }

    public function index()
    {
        $users = $this->api->getUsers();
        return view('users.index', compact('users'));
    }

    public function store(Request $request)
    {
        $request->validate([
            'nombre' => 'required|string|max:80',
            'apellidos' => 'required|string|max:100',
            'correo' => 'required|email',
            'telefono' => 'nullable|string|max:20',
            'id_rol' => 'required|integer|in:1,2,3',
            'contrasena' => 'required|string|min:6',
        ]);

        try {
            $this->api->createUser([
                'nombre' => $request->nombre,
                'apellidos' => $request->apellidos,
                'correo' => $request->correo,
                'telefono' => $request->telefono,
                'id_rol' => (int) $request->id_rol,
                'contrasena' => $request->contrasena,
            ]);
            return back()->with('success', 'Usuario registrado exitosamente.');
        } catch (\Exception $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    public function update(Request $request, int $id)
    {
        $request->validate([
            'nombre' => 'required|string|max:80',
            'apellidos' => 'required|string|max:100',
            'correo' => 'required|email',
            'telefono' => 'nullable|string|max:20',
            'id_rol' => 'required|integer|in:1,2,3',
            'contrasena' => 'nullable|string|min:6',
        ]);

        try {
            $data = [
                'nombre' => $request->nombre,
                'apellidos' => $request->apellidos,
                'correo' => $request->correo,
                'telefono' => $request->telefono,
                'id_rol' => (int) $request->id_rol,
            ];
            if (!empty($request->contrasena)) {
                $data['contrasena'] = $request->contrasena;
            }
            $this->api->updateUser($id, $data);
            return back()->with('success', 'Usuario actualizado exitosamente.');
        } catch (\Exception $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    public function destroy(int $id)
    {
        try {
            $this->api->deleteUser($id);
            return back()->with('success', 'Usuario eliminado exitosamente.');
        } catch (\Exception $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    public function toggleStatus(Request $request, int $id)
    {
        $activo = filter_var($request->activo, FILTER_VALIDATE_BOOLEAN);
        $this->api->toggleUserStatus($id, $activo);
        return back()->with('success', 'Estatus de usuario actualizado.');
    }
}

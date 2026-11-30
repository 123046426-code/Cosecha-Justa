<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Services\FastApiClient;

class ProducerController extends Controller
{
    protected FastApiClient $api;

    public function __construct(FastApiClient $api)
    {
        $this->api = $api;
    }

    public function index()
    {
        $producers = $this->api->getProducers();
        return view('producers.index', compact('producers'));
    }

    public function validateProducer(Request $request, int $id)
    {
        $request->validate(['estatus' => 'required|in:validado,rechazado,pendiente']);
        $this->api->validateProducer($id, $request->estatus);
        return back()->with('success', "Productor actualizado a estado: {$request->estatus}");
    }

    public function update(Request $request, int $id)
    {
        $request->validate([
            'nombre_negocio' => 'required|string|max:100',
            'municipio' => 'required|string|max:80',
            'estado' => 'required|string|max:60',
            'descripcion' => 'nullable|string',
        ]);

        try {
            $this->api->updateProducer($id, [
                'nombre_negocio' => $request->nombre_negocio,
                'municipio' => $request->municipio,
                'estado' => $request->estado,
                'descripcion' => $request->descripcion,
            ]);
            return back()->with('success', 'Expediente del productor actualizado.');
        } catch (\Exception $e) {
            return back()->with('error', $e->getMessage());
        }
    }
}

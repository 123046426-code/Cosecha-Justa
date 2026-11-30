<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Services\FastApiClient;

class DashboardController extends Controller
{
    protected FastApiClient $api;

    public function __construct(FastApiClient $api)
    {
        $this->api = $api;
    }

    public function index()
    {
        $metrics = $this->api->getDashboardMetrics();
        $recentOrders = array_slice($this->api->getAdminOrders(), 0, 5);
        $recentIncidents = array_slice($this->api->getIncidents(), 0, 4);

        return view('dashboard', compact('metrics', 'recentOrders', 'recentIncidents'));
    }
}

<?php

use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Web Routes
|--------------------------------------------------------------------------
|
| Here is where you can register web routes for your application. These
| routes are loaded by the RouteServiceProvider within a group which
| contains the "web" middleware group. Now create something great!
|
*/

Route::get('/', function () {
    return view('home');
});
Route::get('/history', function () {
    return view('history');
});
Route::get('/favourites', function () {
    return view('favourites');
});
Route::get('/about', function () {
    return view('about');
});
Route::get('/privacy', function () {
    return view('pnp');
});

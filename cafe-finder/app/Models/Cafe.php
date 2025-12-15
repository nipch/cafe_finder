<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Cafe extends Model
{
    public function up(): void
{
    Schema::create('cafes', function (Blueprint $table) {
        $table->id();
        $table->string('name');
        $table->string('location');
        $table->float('rating')->default(0);
        $table->integer('price_level'); // misalnya 1 = murah, 3 = mahal
        $table->boolean('has_wifi')->default(false);
        $table->string('open_hours');
        $table->timestamps();
    });
}
    
    use HasFactory;
}


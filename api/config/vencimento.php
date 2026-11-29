<?php

/*
 * Avisos por e-mail de vencimento da mensalidade, enviados pelo portal aos donos dos clientes de todos os
 * produtos (comando avisos:vencimento, de hora em hora das 9h às 20h; cada aviso sai uma vez só).
 * Os produtos não enviam mais esses avisos.
 */
return [

    // Dias que faltam para vencer em que o dono recebe o e-mail (0 = no dia, -1 = no dia seguinte, já vencido).
    'dias' => [15, 7, 3, 1, 0, -1],

    // Quem assina os avisos ("fale com a Rossum").
    'empresa' => env('PLATAFORMA_NOME', 'Rossum'),

];

# Umbra: La última vigilia

Prototipo de RPG de fantasía oscura para un jugador. La interfaz está hecha con Angular; Phaser dibuja el tablero isométrico y las reglas de personaje y combate viven en módulos TypeScript independientes.

## Ejecutar

```bash
npm install
npm start
```

Abre `http://localhost:4200/`. Se requiere Node.js 20.19 o posterior.

## Prototipo actual

- Creación de personaje: caballero, mago o bardo, con tres vestimentas y tres rasgos visuales.
- Mapa isométrico de 7 × 7 con niebla de guerra, paredes, barriles, pilares y una puerta que se puede abrir.
- Combate por turnos con alcance cuerpo a cuerpo, ataques animados, habilidades de clase y pociones.
- Caída animada del enemigo, monedas que se suman de forma visible y botín con rarezas básica, royale y gloriosa.
- Comparación de equipo con opción de equipar una mejora o descartar piezas iguales o peores.
- Personaje, equipo, botín, mobiliario y zonas descubiertas guardados en el almacenamiento local del navegador.

Las reglas están en `src/app/game-rules.ts`, el render isométrico en `src/app/isometric-scene.ts` y el guardado/migración en `src/app/game-storage.ts`. Los sprites pixel art viven en `public/assets/`. Phaser se carga bajo demanda al iniciar el tablero.

## Compilar

```bash
npm run build
```

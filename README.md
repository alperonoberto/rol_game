# Umbra: La última vigilia

RPG roguelite de fantasía oscura para un jugador. Desciende por una mazmorra infinita generada al azar, sube de nivel eligiendo bendiciones, consigue botín y llega más hondo que la vez anterior. La interfaz está hecha con Angular y Phaser dibuja el tablero isométrico.

## Ejecutar

```bash
cd frontend
npm install
npm start
```

Abre `http://localhost:4200/`. Se requiere Node.js 20.19 o posterior.

## Cómo se juega

- **Clic** en una casilla para caminar hasta ella; clic en un enemigo para atacarlo (o acercarte si está lejos).
- **WASD / flechas**: un paso. Choca contra barriles, cofres, puertas o el mercader para usarlos.
- **1** atacar · **2** habilidad de clase · **3** poción · **Espacio** esperar · **Tab** cambiar de objetivo · **E** descender.
- Los enemigos actúan después de cada acción tuya. Bajar la escalera cura un 25 % y recarga la energía.

## Qué hay en el juego

- **Mazmorra procedural**: cada piso tiene salas, pasillos, puertas, pilares, antorchas, barriles, cofres y una escalera. Los mapas crecen con la profundidad.
- **Tres clases** con estilos distintos: el caballero aguanta y golpea de cerca, el mago ataca a distancia con explosiones en área y el bardo aturde, se cura y esquiva.
- **Cinco enemigos** con comportamiento propio: ratas veloces, esqueletos, espectros que atacan a distancia, necrófagos resistentes y versiones élite. Cada 5 pisos espera el **Guardián hueco**, un jefe que invoca esqueletos y sella la escalera.
- **Progresión**: al subir de nivel eliges 1 de 3 bendiciones entre 12 (robo de vida, críticos, espinas, último aliento…). El botín aleatorio tiene tres rarezas y tres ranuras: arma, armadura y amuleto.
- **Mercader** cada 3 pisos: pociones, curación, pergaminos de bendición y equipo raro a cambio del oro que recoges.
- **Muerte permanente** con resumen de la partida, puntuación y récord personal.
- **Sensación de juego**: movimiento animado, números de daño, golpes críticos con sacudida de cámara y pausa de impacto, partículas, iluminación con antorchas, niebla de guerra con línea de visión y sonido sintetizado (sin archivos de audio).

## Estructura

| Archivo | Contenido |
| --- | --- |
| `src/app/game-rules.ts` | Reglas puras y deterministas (semilla guardada en el estado): generación de pisos, IA, combate, progresión, botín y tienda. |
| `src/app/isometric-scene.ts` | Escena de Phaser: cámara, visibilidad, animación de los eventos de cada turno y efectos. |
| `src/app/pixel-art.ts` | Gráficos generados en tiempo real: sprites con cambio de paleta, losetas isométricas, muros, puertas, escaleras y luces. |
| `src/app/sprite-data.ts` | Sprites pixel art en cuadrículas de texto de 16 columnas, fáciles de editar a mano. |
| `src/app/sound.ts` | Efectos de sonido sintetizados con WebAudio. |
| `src/app/game-storage.ts` | Guardado automático de la partida y del récord en el almacenamiento local. |

## Compilar

```bash
cd frontend
npm run build
```

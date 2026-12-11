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
- Los enemigos actúan después de cada acción tuya. Esperar solo deja pasar el turno. Bajar la escalera cura un 20 % y recarga la energía.
- Las casillas que parpadean recibirán un ataque en área en el turno siguiente: apártate.

## Qué hay en el juego

- **Mazmorra procedural**: cada piso tiene salas, pasillos, puertas, pilares, antorchas, barriles, cofres y una escalera. Los mapas crecen con la profundidad.
- **Tres clases** con estilos distintos: el caballero aguanta y golpea de cerca, el mago ataca a distancia con explosiones en área y el bardo aturde, se cura y esquiva.
- **12 enemigos que cambian con la profundidad**: cada uno aparece en una franja de pisos, así que los débiles desaparecen y llegan otros más peligrosos.
  - Pisos 1–8: ratas veloces, murciélagos erráticos que esquivan, esqueletos, espectros a distancia y necrófagos.
  - Desde el 4: arqueros esqueléticos que disparan y retroceden. Desde el 5: hinchados que se inflan y estallan en área (también al morir).
  - Desde el 6: acólitos que curan a sus aliados. Desde el 8: caballeros caídos acorazados. Desde el 10: gárgolas de piedra.
  - Desde el 12: nigromantes que levantan esqueletos. Desde el 14: sombras rapidísimas y difíciles de acertar.
  - Cualquiera puede salir en versión **élite**, más fuerte y con mejor botín.
- **Tres jefes que se van turnando cada 5 pisos**, cada uno con barra de vida propia, nombre y una segunda fase de furia al bajar del 50 %:
  - **Guardián hueco** (piso 5): golpe sísmico alrededor de sí mismo, invoca esqueletos y, furioso, se mueve el doble.
  - **Reina espectral** (piso 10): rayos a distancia, lamentos en cruz o en aspa y teletransporte. En furia invoca espectros.
  - **Rey cadáver** (piso 15): lluvia de huesos sobre ti, ataques que le roban vida e invocaciones.
  - A partir del piso 20 la rotación vuelve a empezar con versiones más fuertes (ascendido, eterno, primigenio).
  - Los ataques en área se **anuncian un turno antes** con casillas que parpadean: siempre se pueden esquivar con un paso.
- **Progresión**: al subir de nivel eliges 1 de 3 bendiciones entre 12 (robo de vida, críticos, espinas, último aliento…). El botín aleatorio tiene tres rarezas y tres ranuras: arma, armadura y amuleto.
- **Recursos escasos**: el oro y las pociones escasean y esperar no cura, así que cada poción cuenta. El **mercader** (cada 3 pisos) vende pociones, curación, pergaminos y equipo raro a precios que hay que ganarse.
- **Muerte permanente** con resumen de la partida, puntuación y récord personal.
- **Música 8 bits** sintetizada en tiempo real: un tema de exploración que cambia de tono en cada región y un tema de combate contra jefes. Se puede silenciar aparte de los efectos.
- **Sensación de juego**: movimiento animado, números de daño, críticos con sacudida de cámara y pausa de impacto, partículas, iluminación con antorchas, niebla de guerra con línea de visión y efectos de sonido.

## Estructura

| Archivo | Contenido |
| --- | --- |
| `src/app/game-rules.ts` | Reglas puras y deterministas (semilla guardada en el estado): generación de pisos, IA, combate, progresión, botín y tienda. |
| `src/app/isometric-scene.ts` | Escena de Phaser: cámara, visibilidad, animación de los eventos de cada turno y efectos. |
| `src/app/pixel-art.ts` | Gráficos generados en tiempo real: sprites con cambio de paleta, losetas isométricas, muros, puertas, escaleras y luces. |
| `src/app/sprite-data.ts` | Sprites pixel art en cuadrículas de texto de 16 columnas, fáciles de editar a mano. |
| `src/app/sound.ts` | Efectos de sonido y secuenciador de música chiptune con WebAudio (partituras incluidas). |
| `src/app/game-storage.ts` | Guardado automático de la partida y del récord en el almacenamiento local. |

## Compilar

```bash
cd frontend
npm run build
```

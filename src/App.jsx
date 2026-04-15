import { useEffect, useRef } from 'react';
import * as Phaser from 'phaser';
import config from './game/config';

function App() {
  const gameRef = useRef(null);

  useEffect(() => {
    if (gameRef.current === null) {
      gameRef.current = new Phaser.Game({
        ...config,
        parent: 'game-container'
      });
    }

    return () => {
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, []);

  return (
    <div className="app">
      <div id="game-container"></div>
    </div>
  );
}

export default App;

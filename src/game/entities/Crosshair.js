export default class Crosshair {
  constructor(scene) {
    this.scene = scene;
    this.graphics = scene.add.graphics();
    this.graphics.setDepth(1000);
    
    this.size = 10;
    this.spread = 0;
    this.targetSpread = 0;
    
    scene.input.setDefaultCursor('none');
  }

  update(x, y, isMoving, isShooting) {
    this.targetSpread = 0;
    if (isMoving) this.targetSpread += 10;
    if (isShooting) this.targetSpread += 20;
    
    this.spread += (this.targetSpread - this.spread) * 0.2;
    
    this.graphics.clear();
    this.graphics.lineStyle(2, 0x00ff00, 1);
    
    const offset = this.size + this.spread;
    const inner = this.spread + 4;

    this.graphics.beginPath();
    this.graphics.moveTo(x, y - inner);
    this.graphics.lineTo(x, y - offset);
    
    this.graphics.moveTo(x, y + inner);
    this.graphics.lineTo(x, y + offset);
    
    this.graphics.moveTo(x - inner, y);
    this.graphics.lineTo(x - offset, y);
    
    this.graphics.moveTo(x + inner, y);
    this.graphics.lineTo(x + offset, y);
    this.graphics.strokePath();

    this.graphics.fillStyle(0x00ff00, 1);
    this.graphics.fillPoint(x, y, 2);
  }
}

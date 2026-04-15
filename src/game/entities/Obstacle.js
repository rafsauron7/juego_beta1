import * as Phaser from 'phaser';

export default class Obstacle extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, type) {
    super(scene, x, y, 'obstacle_' + type);
    scene.add.existing(this);
    scene.physics.add.existing(this, true); // true = isStatic
    scene.obstacles.add(this);

    this.type = type;
    this.destructible = type === 'crate' || type === 'barrel';
    this.health = type === 'barrel' ? 30 : (type === 'crate' ? 50 : Infinity);

    if (!scene.textures.exists('obstacle_' + type)) {
      const g = scene.make.graphics({x:0,y:0,add:false});
      if (type === 'crate') {
        g.fillStyle(0x8B4513); g.fillRect(0,0,40,40);
        g.lineStyle(2, 0x5C3A21); g.strokeRect(0,0,40,40);
        g.moveTo(0,0); g.lineTo(40,40); g.moveTo(40,0); g.lineTo(0,40); g.strokePath();
      } else if (type === 'barrel') {
        g.fillStyle(0xff0000); g.fillCircle(20,20,20);
        g.lineStyle(2, 0x000000); g.strokeCircle(20,20,20);
      } else { 
        g.fillStyle(0x555555); g.fillRect(0,0,60,60);
      }
      g.generateTexture('obstacle_'+type, type === 'wall' ? 60 : 40, type === 'wall' ? 60 : 40);
    }
    this.setTexture('obstacle_' + type);
    
    // Correct body size based on generated graphic
    this.body.setSize(type === 'wall' ? 60 : 40, type === 'wall' ? 60 : 40);
  }

  takeDamage(amount) {
    if (!this.destructible) return;
    
    this.health -= amount;
    
    if (this.scene.cache.audio.exists('hit_wood')) {
        this.scene.sound.play('hit_wood', { volume: 0.5 });
    }

    this.scene.tweens.add({
      targets: this, scaleX: 0.9, scaleY: 0.9, yoyo: true, duration: 50
    });

    if (this.health <= 0) {
      if (this.scene.cache.audio.exists('break')) {
        this.scene.sound.play('break');
      }
      this.scene.sparkBlood(this.x, this.y, this.type === 'barrel' ? 0xffaa00 : 0x8B4513);
      this.destroy();
    }
  }
}

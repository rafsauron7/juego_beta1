import * as Phaser from 'phaser';

export default class Bullet extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'bullet');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    if (!scene.textures.exists('bullet')) {
      const g = scene.make.graphics({x:0, y:0, add: false});
      g.fillStyle(0xffff00);
      g.fillRect(0, 0, 8, 4);
      g.generateTexture('bullet', 8, 4);
    }
    this.setTexture('bullet');

    this.speed = 1000;
    this.damage = 10;
    
    scene.time.delayedCall(1500, () => {
      if (this.active) this.destroy();
    });
    
    scene.bullets.add(this);
  }

  fire(angle) {
    this.setRotation(angle);
    this.scene.physics.velocityFromRotation(angle, this.speed, this.body.velocity);
  }
}

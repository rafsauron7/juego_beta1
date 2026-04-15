import * as Phaser from 'phaser';
import Drop from './Drop';

export default class Zombie extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, type = 'normal') {
    let sprite = 'zombie_normal_v2';
    if (type === 'runner') sprite = 'zombie_runner_v2';
    
    // Tank Sprite logic individualized
    if (type === 'tank') {
        sprite = scene.textures.exists('zombie_tank') ? 'zombie_tank' : 'zombie_normal_v2';
    }
    
    super(scene, x, y, sprite);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    scene.zombies.add(this);

    this.type = type;
    this.setupStats();
    
    this.body.setSize(this.width * 0.5, this.height * 0.5);

    // Occasional groans
    this.scene.time.addEvent({
        delay: Phaser.Math.Between(4000, 10000),
        callback: () => {
            if (this.active && scene.cache.audio.exists('zombie_groan') && Math.random() < 0.2) {
                scene.sound.play('zombie_groan', { volume: 0.3 });
            }
        },
        loop: true
    });
  }

  setupStats() {
    switch (this.type) {
      case 'runner':
        this.health = 15;
        this.speed = 220;
        this.damage = 5;
        this.setScale(0.12);
        if (!this.scene.textures.exists('zombie_runner_v2')) this.setTint(0xff8888);
        break;
      case 'tank':
        this.health = 150;
        this.speed = 80;
        this.damage = 25;
        this.setScale(0.35);
        if (!this.scene.textures.exists('zombie_tank')) this.setTint(0x88ff88);
        break;
      default: // normal
        this.health = 30;
        this.speed = 120;
        this.damage = 10;
        this.setScale(0.15);
        break;
    }
  }

  update(player) {
    if (!this.active || this.health <= 0 || !player.active || player.health <= 0) {
      this.setVelocity(0, 0);
      return;
    }

    const angle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
    this.setRotation(angle);
    this.scene.physics.velocityFromRotation(angle, this.speed, this.body.velocity);
  }

  takeDamage(amount) {
    if (this.health <= 0) return;
    this.health -= amount;
    
    if (this.scene.cache.audio.exists('hit')) {
        this.scene.sound.play('hit', { volume: 0.5 });
    }

    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(50, () => {
      if (!this.active) return;
      this.clearTint();
      if (this.type === 'runner' && !this.scene.textures.exists('zombie_runner_v2')) this.setTint(0xff8888);
      else if (this.type === 'tank' && !this.scene.textures.exists('zombie_tank')) this.setTint(0x88ff88);
    });

    if (this.health <= 0) {
      this.scene.addScore(this.type === 'tank' ? 50 : this.type === 'runner' ? 20 : 10);
      this.scene.sparkBlood(this.x, this.y, 0xff0000);
      this.dropLoot();
      this.destroy();
    }
  }

  dropLoot() {
    const chance = Math.random();
    if (chance < 0.25) {
      let type = 'health';
      const r = Math.random();
      if (r < 0.4) type = 'ammo';
      else if (r > 0.8) type = Math.random() < 0.5 ? 'weapon_shotgun' : 'weapon_machinegun';
      
      new Drop(this.scene, this.x, this.y, type);
    }
  }
}

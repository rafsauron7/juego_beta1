import * as Phaser from 'phaser';
import Player from '../entities/Player';
import Zombie from '../entities/Zombie';
import Crosshair from '../entities/Crosshair';
import Obstacle from '../entities/Obstacle';

export default class MainScene extends Phaser.Scene {
  constructor() {
    super('MainScene');
  }

  preload() {
    this.load.image('player_v2', '/assets/player_v2.png');
    this.load.image('zombie_normal_v2', '/assets/zombie_normal_v2.png');
    this.load.image('zombie_runner_v2', '/assets/zombie_runner_v2.png');
    this.load.image('floor', '/assets/floor.png');
    // Tank Sprite aislado
    this.load.image('zombie_tank', '/assets/zombie_tank.png');

    // Audio preloads (el juego no crasheará si no existen gracias a la checkeada previa)
    this.load.audio('bgm', '/assets/audio/bgm.mp3');
    this.load.audio('shoot', '/assets/audio/shoot.mp3');
    this.load.audio('shoot_shotgun', '/assets/audio/shoot_shotgun.mp3');
    this.load.audio('shoot_machinegun', '/assets/audio/shoot_machinegun.mp3');
    this.load.audio('hit', '/assets/audio/hit.mp3');
    this.load.audio('hit_wood', '/assets/audio/hit_wood.mp3');
    this.load.audio('break', '/assets/audio/break.mp3');
    this.load.audio('zombie_groan', '/assets/audio/zombie_groan.mp3');
  }

  create() {
    if (this.cache.audio.exists('bgm')) {
        this.sound.play('bgm', { loop: true, volume: 0.3 });
    }

    this.add.tileSprite(0, 0, 8000, 8000, 'floor').setOrigin(0.5).setAlpha(0.6);

    this.bullets = this.physics.add.group();
    this.zombies = this.physics.add.group();
    this.drops = this.physics.add.group();
    this.obstacles = this.physics.add.staticGroup();

    // Generar obstáculos aleatorios
    this.generateObstacles();

    this.player = new Player(this, 0, 0);
    this.crosshair = new Crosshair(this);
    
    this.score = 0;
    this.level = 1;
    this.killsThisLevel = 0;
    this.killsToNextLevel = 10;
    
    this.uiText = this.add.text(20, 20, 'Nivel: 1 | Puntos: 0', {
      fontFamily: 'Courier', fontSize: '24px', color: '#ffffff', backgroundColor: '#00000088', padding: { x: 10, y: 5 }
    }).setScrollFactor(0).setDepth(100);

    this.weaponUi = this.add.text(this.cameras.main.width - 250, this.cameras.main.height - 50, 'Arma: Pistola', {
      fontFamily: 'Courier', fontSize: '20px', color: '#00ff00', backgroundColor: '#00000088', padding: { x: 10, y: 5 }
    }).setScrollFactor(0).setDepth(100);

    this.cameras.main.setZoom(1.2);

    // Collisions and Overlaps
    this.physics.add.collider(this.player, this.obstacles);
    this.physics.add.collider(this.zombies, this.zombies);
    this.physics.add.collider(this.zombies, this.obstacles);
    
    this.physics.add.collider(this.bullets, this.obstacles, (bullet, obstacle) => {
      bullet.destroy();
      obstacle.takeDamage(bullet.damage);
    });

    this.physics.add.overlap(this.bullets, this.zombies, (bullet, zombie) => {
      zombie.takeDamage(bullet.damage);
      bullet.destroy();
    });

    this.physics.add.overlap(this.player, this.zombies, (player, zombie) => {
      if (!player.isDashing) {
        player.takeDamage(zombie.damage);
        const angle = Phaser.Math.Angle.Between(player.x, player.y, zombie.x, zombie.y);
        this.physics.velocityFromRotation(angle, 400, zombie.body.velocity);
      }
    });

    this.physics.add.overlap(this.player, this.drops, (player, drop) => {
      drop.collect(player);
    });

    this.spawnEvent = this.time.addEvent({
      delay: 2000,
      callback: this.spawnZombie,
      callbackScope: this,
      loop: true
    });
  }

  generateObstacles() {
    const numObstacles = 100;
    for (let i = 0; i < numObstacles; i++) {
      const radius = Math.random() * 2000 + 150; // no spawn too close to 0,0
      const angle = Math.random() * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;

      const r = Math.random();
      let type = 'wall';
      if (r < 0.4) type = 'crate';
      else if (r < 0.7) type = 'barrel';

      new Obstacle(this, x, y, type);
    }
  }

  update(time, delta) {
    if (this.player.health <= 0) return;

    const pointer = this.input.activePointer;
    
    const camTargetX = this.player.x + (pointer.worldX - this.player.x) * 0.2;
    const camTargetY = this.player.y + (pointer.worldY - this.player.y) * 0.2;
    
    this.cameras.main.scrollX += (camTargetX - this.cameras.main.width/2 - this.cameras.main.scrollX) * 0.1;
    this.cameras.main.scrollY += (camTargetY - this.cameras.main.height/2 - this.cameras.main.scrollY) * 0.1;

    this.crosshair.update(pointer.worldX, pointer.worldY, this.player.isMoving, this.player.isShooting);
    this.player.update(time, delta, pointer);

    const w = this.player.weapons[this.player.currentWeaponIndex];
    const ammoText = w.type === 'pistol' ? '∞' : `${w.ammo}/${w.maxAmmo}`;
    this.weaponUi.setText(`Arma: ${w.type.toUpperCase()} [${ammoText}]`);
    this.weaponUi.setPosition(this.cameras.main.width - this.weaponUi.width - 20, this.cameras.main.height - 40);

    this.zombies.getChildren().forEach(zombie => {
      zombie.update(this.player);
    });
  }

  spawnZombie() {
    if (this.player.health <= 0) return;

    const radius = 600;
    const angle = Math.random() * Math.PI * 2;
    const x = this.player.x + Math.cos(angle) * radius;
    const y = this.player.y + Math.sin(angle) * radius;

    let type = 'normal';
    const rand = Math.random();
    if (this.level >= 4 && rand < 0.2) type = 'tank';
    else if (this.level >= 2 && rand < 0.4) type = 'runner';

    new Zombie(this, x, y, type);
  }

  addScore(points) {
    this.score += points;
    this.killsThisLevel++;
    if (this.killsThisLevel >= this.killsToNextLevel) {
      this.levelUp();
    }
    this.uiText.setText(`Nivel: ${this.level} | Puntos: ${this.score}`);
  }

  levelUp() {
    this.level++;
    this.killsThisLevel = 0;
    this.killsToNextLevel = Math.floor(this.killsToNextLevel * 1.5);
    
    const newDelay = Math.max(400, 2000 - (this.level * 200));
    this.spawnEvent.reset({ delay: newDelay, callback: this.spawnZombie, callbackScope: this, loop: true });

    const text = this.add.text(this.player.x, this.player.y - 50, `NIVEL ${this.level}!`, {
      fontFamily: 'Courier', fontSize: '32px', color: '#ffff00', fontStyle: 'bold'
    }).setOrigin(0.5);
    
    this.tweens.add({
      targets: text, y: text.y - 100, alpha: 0, duration: 2000, onComplete: () => text.destroy()
    });
  }

  sparkBlood(x, y, colorCode = 0xff0000) {
    if (!this.textures.exists('bullet')) return;
    try {
      const particles = this.add.particles(x, y, 'bullet', {
        speed: { min: 50, max: 200 }, angle: { min: 0, max: 360 }, scale: { start: 0.5, end: 0 }, tint: colorCode,
        lifespan: 300, quantity: 15
      });
      this.time.delayedCall(400, () => particles.destroy());
    } catch(e) {}
  }

  gameOver() {
    this.spawnEvent.remove();
    if (this.cache.audio.exists('bgm')) this.sound.stopAll();
    
    this.cameras.main.shake(500, 0.02);
    
    this.add.text(this.cameras.main.scrollX + this.cameras.main.width/2, this.cameras.main.scrollY + this.cameras.main.height/2, 'GAME OVER', {
      fontFamily: 'Courier', fontSize: '48px', color: '#ff0000', fontStyle: 'bold', backgroundColor: '#000000'
    }).setOrigin(0.5).setDepth(2000);
    
    this.time.delayedCall(3000, () => {
      this.scene.restart();
    });
  }
}

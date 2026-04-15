import * as Phaser from 'phaser';
import Bullet from './Bullet';

export default class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'player_v2');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setScale(0.2); 
    this.body.setSize(this.width * 0.4, this.height * 0.4);
    
    this.speed = 250;
    this.health = 100;
    this.maxHealth = 100;

    this.isDashing = false;
    this.dashCooldown = 0;
    this.dashDuration = 200;
    this.lastDashTime = 0;

    this.cursors = scene.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE
    });

    this.weapons = [
      { type: 'pistol', damage: 10, fireRate: 250, ammo: Infinity, maxAmmo: Infinity, bulletsPerShot: 1, spread: 0.05, sfx: 'shoot' }
    ];
    this.currentWeaponIndex = 0;

    this.lastFired = 0;
    this.isShooting = false;
    this.isMoving = false;

    this.hpBar = scene.add.graphics();
    this.hpBar.setDepth(10);
    this.dashBar = scene.add.graphics();
    this.dashBar.setDepth(10);

    scene.input.on('wheel', (pointer, gameObjects, deltaX, deltaY, deltaZ) => {
      if (deltaY > 0) this.currentWeaponIndex = (this.currentWeaponIndex + 1) % this.weapons.length;
      else this.currentWeaponIndex = (this.currentWeaponIndex - 1 + this.weapons.length) % this.weapons.length;
    });

    scene.input.keyboard.on('keydown-ONE', () => this.currentWeaponIndex = 0);
    scene.input.keyboard.on('keydown-TWO', () => { if (this.weapons.length > 1) this.currentWeaponIndex = 1; });
    scene.input.keyboard.on('keydown-THREE', () => { if (this.weapons.length > 2) this.currentWeaponIndex = 2; });
  }

  update(time, delta, pointer) {
    if (this.health <= 0) return;

    this.hpBar.clear();
    this.hpBar.fillStyle(0xff0000, 1);
    this.hpBar.fillRect(this.x - 20, this.y - 45, 40, 5);
    this.hpBar.fillStyle(0x00ff00, 1);
    this.hpBar.fillRect(this.x - 20, this.y - 45, 40 * (this.health / this.maxHealth), 5);

    const Math_min = Math.min;
    const cdRatio = Math_min(1, (time - this.lastDashTime) / 1000);
    this.dashBar.clear();
    this.dashBar.fillStyle(0x0000ff, 1);
    this.dashBar.fillRect(this.x - 20, this.y - 38, 40 * cdRatio, 3);

    let velocityX = 0;
    let velocityY = 0;
    if (this.cursors.left.isDown) velocityX = -1; else if (this.cursors.right.isDown) velocityX = 1;
    if (this.cursors.up.isDown) velocityY = -1; else if (this.cursors.down.isDown) velocityY = 1;

    const moveVector = new Phaser.Math.Vector2(velocityX, velocityY).normalize();

    if (Phaser.Input.Keyboard.JustDown(this.cursors.space) && cdRatio >= 1 && moveVector.lengthSq() > 0) {
      this.isDashing = true;
      this.lastDashTime = time;
      this.scene.tweens.add({ targets: this, alpha: 0.5, yoyo: true, duration: 100 });
      this.scene.time.delayedCall(this.dashDuration, () => { this.isDashing = false; });
    }

    const currentSpeed = this.isDashing ? this.speed * 2.5 : this.speed;
    this.setVelocity(moveVector.x * currentSpeed, moveVector.y * currentSpeed);
    
    this.isMoving = moveVector.lengthSq() > 0;

    const angle = Phaser.Math.Angle.Between(this.x, this.y, pointer.worldX, pointer.worldY);
    if (!this.isDashing) this.setRotation(angle);

    this.isShooting = pointer.isDown;
    const currentWeapon = this.weapons[this.currentWeaponIndex];

    if (this.isShooting && time > this.lastFired && !this.isDashing) {
      if (currentWeapon.ammo > 0 || currentWeapon.type === 'pistol') {
        this.shoot(pointer, angle, currentWeapon);
        this.lastFired = time + currentWeapon.fireRate;
        if (currentWeapon.type !== 'pistol') currentWeapon.ammo--;
      }
    }
  }

  shoot(pointer, angle, weapon) {
    if (this.scene.cache.audio.exists(weapon.sfx)) {
        this.scene.sound.play(weapon.sfx, { volume: 0.4 });
    } else if (this.scene.cache.audio.exists('shoot')) {
        this.scene.sound.play('shoot', { volume: 0.4 });
    }

    for (let i = 0; i < weapon.bulletsPerShot; i++) {
        let spreadAngle = angle;
        let maxSpread = weapon.spread;
        if (this.isMoving) maxSpread += 0.1;
        spreadAngle += Phaser.Math.FloatBetween(-maxSpread, maxSpread);

        const bullet = new Bullet(this.scene, this.x, this.y);
        bullet.damage = weapon.damage;
        bullet.fire(spreadAngle);
    }
    this.scene.cameras.main.shake(50, weapon.bulletsPerShot > 1 ? 0.005 : 0.002);
  }

  takeDamage(amount) {
    if (this.health <= 0 || this.isDashing) return;
    this.health -= amount;
    this.setTint(0xff0000);
    this.scene.time.delayedCall(100, () => { this.clearTint(); });

    if (this.health <= 0) {
      this.setTint(0x555555);
      this.hpBar.destroy();
      this.dashBar.destroy();
      this.scene.gameOver();
    }
  }
}

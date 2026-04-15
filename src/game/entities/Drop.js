import * as Phaser from 'phaser';

export default class Drop extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, type) {
    super(scene, x, y, 'drop_' + type);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    scene.drops.add(this);

    this.type = type;

    if (!scene.textures.exists('drop_' + type)) {
      const g = scene.make.graphics({x:0,y:0,add:false});
      if (type === 'health') {
        g.fillStyle(0xffffff); g.fillRect(0,0,20,20);
        g.fillStyle(0xff0000); g.fillRect(8,4,4,12); g.fillRect(4,8,12,4);
      } else if (type === 'ammo') {
        g.fillStyle(0x00ff00); g.fillRect(0,0,20,15);
      } else {
        g.fillStyle(0x5555ff); g.fillRect(0,0,30,10);
      }
      g.generateTexture('drop_'+type, 30, 20);
    }
    this.setTexture('drop_' + type);

    this.body.setDrag(100, 100);
    const angle = Math.random() * Math.PI * 2;
    this.scene.physics.velocityFromRotation(angle, 150, this.body.velocity);

    scene.time.delayedCall(7000, () => {
      if(!this.active) return;
      scene.tweens.add({
        targets: this, alpha: 0, yoyo: true, repeat: 5, duration: 200,
        onComplete: () => { if (this.active) this.destroy(); }
      });
    });
  }

  collect(player) {
    let collected = false;
    if (this.type === 'health' && player.health < player.maxHealth) {
      player.health = Math.min(player.maxHealth, player.health + 30);
      collected = true;
    } 
    else if (this.type === 'ammo') {
      const currentWeapon = player.weapons[player.currentWeaponIndex];
      if (currentWeapon.type !== 'pistol') {
        currentWeapon.ammo = Math.min(currentWeapon.maxAmmo, currentWeapon.ammo + 50);
        collected = true;
      }
    }
    else if (this.type.startsWith('weapon_')) {
      const weaponType = this.type.replace('weapon_', '');
      const hasWeapon = player.weapons.find(w => w.type === weaponType);
      if (!hasWeapon) {
        if (weaponType === 'shotgun') {
          player.weapons.push({ type: 'shotgun', damage: 15, fireRate: 600, ammo: 30, maxAmmo: 60, bulletsPerShot: 5, spread: 0.3, sfx: 'shoot_shotgun' });
        } else if (weaponType === 'machinegun') {
          player.weapons.push({ type: 'machinegun', damage: 8, fireRate: 80, ammo: 100, maxAmmo: 200, bulletsPerShot: 1, spread: 0.1, sfx: 'shoot_machinegun' });
        }
        collected = true;
      } else {
        hasWeapon.ammo = Math.min(hasWeapon.maxAmmo, hasWeapon.ammo + (weaponType === 'shotgun' ? 15 : 50));
        collected = true;
      }
    }

    if (collected) {
      const t = this.scene.add.text(this.x, this.y - 20, '+', { fontSize: '16px', color: '#fff' });
      this.scene.tweens.add({ targets: t, y: t.y - 30, alpha: 0, duration: 1000, onComplete: () => t.destroy() });
      this.destroy();
    }
  }
}

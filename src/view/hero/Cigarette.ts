import Phaser from 'phaser';

const PUFFS = 7;
const PUFF_LIFE = 80;
const BUTT_LIFE = 80;
/** One round of smoking, steps: the hand goes up, the ember glows, smoke goes out. */
const ROUND = 170;
const DRAG_FROM = 40, DRAG_TO = 85, BLOW_FROM = 95, BLOW_TO = 135;

type Image = Phaser.GameObjects.Image;

/** The last cigarette before the climb. Only a picture: it never waits for anything and nothing waits for it. */
export class Cigarette {
  smoking = false;
  private t = 0;
  private readonly puffs: Image[] = [];
  /** x, y, vx, vy, steps left. */
  private readonly data = new Float64Array(PUFFS * 5);
  private next = 0;
  private readonly ember: Image;
  private butt!: Image;
  private bx = 0; private by = 0; private bvx = 0; private bvy = 0; private bLeft = 0;

  constructor(scene: Phaser.Scene, private readonly unit: number) {
    const light = (key: string): Image => scene.add.image(0, 0, 'light', key).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    for (let i = 0; i < PUFFS; i++) this.puffs.push(light('glow').setTint(0xb8a8d8));
    this.ember = light('spark').setTint(0xff7a30);
  }
  buildButt(scene: Phaser.Scene): void { this.butt = scene.add.image(0, 0, 'base', 'cigarette').setVisible(false); }

  reset(smoking: boolean): void {
    this.smoking = smoking;
    this.t = 20;
    this.data.fill(0);
    this.bLeft = 0;
  }
  /** 1 when the hand is at the mouth. */
  get raised(): boolean { const t = this.t % ROUND; return t > 20 && t < DRAG_TO + 5; }

  /** The first move of the player: the butt flies away, the climber is already running. */
  toss(x: number, y: number, facing: number): void {
    if (!this.smoking) return;
    this.smoking = false;
    this.bx = x; this.by = y;
    this.bvx = facing * 5.5; this.bvy = 7;
    this.bLeft = BUTT_LIFE;
  }

  /** `ground`: height of the floor under the start. */
  step(hx: number, hy: number, facing: number, ground: number): void {
    if (this.smoking) {
      const t = ++this.t % ROUND;
      if (t > BLOW_FROM && t < BLOW_TO && t % 8 === 0) this.puff(hx, hy, facing * (0.9 + Math.random() * 0.5), 0.35 + Math.random() * 0.3);
    }
    const d = this.data;
    for (let i = 0; i < d.length; i += 5) {
      if (d[i + 4]! <= 0) continue;
      d[i + 4]!--;
      d[i]! += d[i + 2]! / 60; d[i + 1]! += d[i + 3]! / 60;
      d[i + 2]! *= 0.975;
    }
    if (this.bLeft <= 0) return;
    this.bLeft--;
    this.bvy -= 26 / 60;
    this.bx += this.bvx / 60; this.by += this.bvy / 60;
    if (this.by < ground + 0.06 && this.bvy < 0) { this.by = ground + 0.06; this.bvy *= -0.4; this.bvx *= 0.6; }
  }
  private puff(x: number, y: number, vx: number, vy: number): void {
    this.data.set([x, y, vx, vy, PUFF_LIFE], this.next * 5);
    this.next = (this.next + 1) % PUFFS;
  }

  /** `hand`: where the burning end is on the screen while smoking. */
  draw(hand: { x: number; y: number }, toX: (x: number) => number, toY: (y: number) => number): void {
    for (let i = 0; i < PUFFS; i++) {
      const left = this.data[i * 5 + 4]!, age = 1 - left / PUFF_LIFE;
      this.puffs[i]!.setVisible(left > 0);
      if (left > 0) this.puffs[i]!.setPosition(toX(this.data[i * 5]!), toY(this.data[i * 5 + 1]!)).setScale(0.12 + age * 0.28).setAlpha((1 - age) * 0.4);
    }
    const flying = this.bLeft > 0, t = this.t % ROUND, drag = t > DRAG_FROM && t < DRAG_TO ? 1 : 0.45;
    this.ember.setVisible(this.smoking || flying);
    this.butt.setVisible(flying);
    if (this.smoking) this.ember.setPosition(hand.x, hand.y).setScale(0.7 + 0.5 * drag).setAlpha(drag);
    if (!flying) return;
    const turn = this.bvx * this.bLeft * 0.05, alpha = Math.min(1, this.bLeft / 20), x = toX(this.bx), y = toY(this.by);
    this.butt.setPosition(x, y).setRotation(turn).setAlpha(alpha);
    this.ember.setPosition(x + Math.cos(turn) * 0.1 * this.unit, y + Math.sin(turn) * 0.1 * this.unit).setScale(1).setAlpha(alpha);
  }
}

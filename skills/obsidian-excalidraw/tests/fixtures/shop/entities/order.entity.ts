import { Column, Entity, OneToMany } from 'typeorm';
export enum OrderStatus { PENDING = 'pending', PAID = 'paid' }
// class Commented { x: string }
@Entity({ name: 'orders; {weird}' })
export class Order extends BaseEntity {
  @PrimaryColumn() id: string;
  @Column({ type: 'enum', enum: OrderStatus })
  status: OrderStatus = OrderStatus.PENDING;
  @OneToMany(() => OrderItem, (i) => i.order)
  items: OrderItem[];
  coupon?: Coupon | null;
  static create(user: { id: string }, ...items: OrderItem[]): Order {
    if (!items.length) { throw new Error('class Fake {'); }
    return new Order();
  }
  get total(): number { return this.items.reduce((s, i) => s + i.price, 0); }
}
export class OrderItem { price: number; qty = 1; }
export class Coupon { #secret: string; code: string }

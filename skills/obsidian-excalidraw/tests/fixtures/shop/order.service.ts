export interface OrderRepository {
  findById(id: string): Promise<Order | null>;
  save(order: Order): Promise<void>;
}
export abstract class BaseService<T> {
  protected abstract validate(input: T): boolean;
}
@Injectable()
export class OrderService extends BaseService<CreateOrderDto> implements OnModuleInit {
  private readonly cache = new Map<string, Order>();
  constructor(
    @Inject('REPO') private readonly repo: OrderRepository,
    private readonly mailer: MailService,
  ) { super(); }
  async checkout(dto: CreateOrderDto): Promise<Order> { return this.repo.save(dto as any) as any; }
  protected validate(input: CreateOrderDto) { return !!input; }
  onModuleInit() {}
}
export class CreateOrderDto { items: { id: string; qty: number }[]; note?: string }
@Injectable()
export class MailService { send = async (to: string): Promise<void> => {}; }

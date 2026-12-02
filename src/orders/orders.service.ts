import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Order } from './entities/order.entity.js';
import { OrderItem } from '../order-items/entities/order-item.entity.js';
import { Book } from '../books/entities/book-entitiy.js';
import { Customer } from '../customers/entities/customer.entity.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto.js';

@Injectable()
export class OrdersService {
    constructor(
        @InjectRepository(Order)
        private readonly orderRepository: Repository<Order>,
        private readonly dataSource: DataSource,
    ) {}

    private readonly relations = {
        customer: true,
        items: { book: true },
        payment: true,
        shipment: true,
    };

    async findAll(): Promise<Order[]> {
        return await this.orderRepository.find({ relations: this.relations });
    }

    async findById(id: string): Promise<Order> {
        const order = await this.orderRepository.findOne({
            where: { id },
            relations: this.relations,
        });
        if (!order) {
            throw new NotFoundException(`Order ${id} tidak ditemukan`);
        }
        return order;
    }

    // membuat order + order_items, stok buku berkurang (satu transaksi)
    // semua berhasil -> commit (data tersimpan)
    // ada yang gagal -> rollback (tidak ada yang tersimpan)
    async create(dto: CreateOrderDto): Promise<Order> {
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction(); // mulai transaksi

        try {
            const manager = queryRunner.manager;

            const customer = await manager.findOneBy(Customer, { id: dto.customer_id });
            if (!customer) {
                throw new NotFoundException(`Customer ${dto.customer_id} tidak ditemukan`);
            }

            // 1. Buat order baru
            const newOrder = manager.create(Order, {
                customer,
                order_number: `ORD-${Date.now()}`,
                status: 'pending',
                total_amount: 0,
            });

            // 2. Simpan order
            const order = await manager.save(newOrder);

            let total = 0;
            const items: OrderItem[] = [];

            // 3. Membuat order detail untuk setiap item
            for (const item of dto.items) {
                // 4. Jika buku tidak ditemukan, throw error
                const book = await manager.findOneBy(Book, { id: item.book_id });
                if (!book) {
                    throw new NotFoundException(`Buku ${item.book_id} tidak ditemukan`);
                }

                // 5. Periksa apakah stok buku cukup
                if (!book.is_available || book.stock < item.quantity) {
                    throw new BadRequestException(`Stok buku "${book.title}" tidak cukup`);
                }

                // 6. Jika stok cukup, kurangi stok buku
                book.stock -= item.quantity;
                await manager.save(book);

                const price = Number(book.price);
                const subtotal = price * item.quantity;
                total += subtotal;

                // 7. Buat order detail
                items.push(
                    manager.create(OrderItem, {
                        order,
                        book,
                        quantity: item.quantity,
                        price,
                        subtotal,
                    }),
                );
            }

            // 8. Simpan order detail
            await manager.save(items);

            // perbarui total harga setelah semua item dihitung
            order.total_amount = total;
            await manager.save(order);

            await queryRunner.commitTransaction(); // semua berhasil -> simpan permanen
            return await this.findById(order.id);
        } catch (error) {
            await queryRunner.rollbackTransaction(); // ada yang gagal -> batalkan semua
            throw error;
        } finally {
            await queryRunner.release(); // kembalikan koneksi
        }
    }

    async updateStatus(id: string, dto: UpdateOrderStatusDto): Promise<Order> {
        await this.findById(id);
        await this.orderRepository.update(id, { status: dto.status });
        return await this.findById(id);
    }

    async remove(id: string): Promise<{ message: string; deletedId: string }> {
        await this.findById(id);
        await this.orderRepository.delete(id);
        return { message: `Order ${id} berhasil dihapus`, deletedId: id };
    }
}
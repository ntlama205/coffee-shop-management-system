import * as orderService from '../services/orderService.js';
import { validateNewOrder, validateStatusUpdate } from '../validators/orderValidator.js';
import { isValidId } from '../validators/helpers.js';
import { ORDER_STATUSES } from '../config/constants.js';
import { isValidDateString } from '../utils/dates.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/response.js';

function orderIdFrom(req) {
  const { id } = req.params;
  if (!isValidId(id, 'ord')) throw ApiError.notFound('Order not found');
  return id;
}

// POST /api/orders  (public - customers place orders)
export async function create(req, res) {
  const order = await orderService.createOrder(validateNewOrder(req.body));
  sendSuccess(res, orderService.toPublicOrder(order), { status: 201, message: 'Order placed successfully' });
}

// GET /api/orders?status=Pending&date=2026-11-08&search=CAF  (staff)
export async function list(req, res) {
  const { status, date, search } = req.query;

  if (status && !ORDER_STATUSES.includes(status)) {
    throw ApiError.badRequest(`Invalid order status. Use one of: ${ORDER_STATUSES.join(', ')}`);
  }
  if (date && !isValidDateString(date)) {
    throw ApiError.badRequest('Date must be written as YYYY-MM-DD');
  }

  const orders = await orderService.listOrders({
    status,
    date,
    search: typeof search === 'string' ? search.trim().slice(0, 60) : undefined
  });
  sendSuccess(res, orders);
}

// GET /api/orders/:id  (public view for customers, full view for staff)
export async function getOne(req, res) {
  const order = await orderService.getOrder(orderIdFrom(req));
  sendSuccess(res, req.user ? order : orderService.toPublicOrder(order));
}

// GET /api/orders/track/:orderNumber  (public - order tracking page)
export async function track(req, res) {
  const { orderNumber } = req.params;
  if (!/^CAF-\d{8}-\d{3,}$/i.test(orderNumber)) {
    throw ApiError.badRequest('Order numbers look like CAF-20261108-001');
  }
  const order = await orderService.getOrderByNumber(orderNumber);
  sendSuccess(res, orderService.toPublicOrder(order));
}

// PATCH /api/orders/:id/status  (staff)
export async function updateStatus(req, res) {
  const id = orderIdFrom(req);
  const status = validateStatusUpdate(req.body);
  const order = await orderService.updateOrderStatus(id, status, req.user.username);
  sendSuccess(res, order, { message: `Order ${order.orderNumber} is now ${order.status}` });
}

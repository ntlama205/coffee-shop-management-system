// The order workflow, in the same order as the backend enforces it.
// (The backend is the authority - this copy is only used to draw the UI.)

export const ORDER_STATUSES = ['Pending', 'Preparing', 'Ready', 'Collected'];

export const NEXT_STATUS = {
  Pending: 'Preparing',
  Preparing: 'Ready',
  Ready: 'Collected',
  Collected: null
};

export const STATUS_INFO = {
  Pending: { label: 'Order received', customerText: 'We have your order and will start on it shortly.', action: 'Start preparing' },
  Preparing: { label: 'Being prepared', customerText: 'Our baristas are making your order right now.', action: 'Mark ready' },
  Ready: { label: 'Ready to collect', customerText: 'Your order is ready - please collect it at the counter.', action: 'Mark collected' },
  Collected: { label: 'Collected', customerText: 'Enjoy! Thank you for visiting Bean & Basalt.', action: null }
};

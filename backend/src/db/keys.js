// Every Redis key the application uses is built here, so the whole
// database layout can be understood by reading this one file.
//
//   KEY                                   TYPE         VALUE
//   cafe:menu:{id}                        String       JSON of one menu item
//   cafe:menu:ids                         Set          ids of all menu items
//   cafe:order:{id}                       String       JSON of one order
//   cafe:orders:all                       Sorted set   order ids, score = created time (ms)
//   cafe:orders:day:{YYYY-MM-DD}          Set          ids of orders placed that day
//   cafe:order-number:{orderNumber}       String       order id (lookup for order tracking)
//   cafe:counter:order:{YYYYMMDD}         String       daily counter used to build order numbers
//   cafe:staff:{username}                 String       JSON of a staff account (hashed password)

import { env } from '../config/env.js';

const p = () => env.keyPrefix;

export const keys = {
  menuItem: (id) => `${p()}menu:${id}`,
  menuIds: () => `${p()}menu:ids`,

  order: (id) => `${p()}order:${id}`,
  ordersAll: () => `${p()}orders:all`,
  ordersByDay: (date) => `${p()}orders:day:${date}`,
  orderNumber: (orderNumber) => `${p()}order-number:${orderNumber}`,
  orderCounter: (compactDate) => `${p()}counter:order:${compactDate}`,

  staff: (username) => `${p()}staff:${username.toLowerCase()}`
};

// Order management: filter, search, open details and move orders through the workflow.
// Filters are kept in the URL (?status=Pending&date=...) so links from the dashboard work.

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useFetch } from '../../hooks/useFetch.js';
import { useInterval } from '../../hooks/useInterval.js';
import { orderService } from '../../services/orderService.js';
import { useToast } from '../../context/ToastContext.jsx';
import OrderTable from '../../components/staff/OrderTable.jsx';
import OrderDetails from '../../components/staff/OrderDetails.jsx';
import Modal from '../../components/common/Modal.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/StateViews.jsx';
import { ORDER_STATUSES } from '../../utils/orderStatus.js';
import { formatMoney, formatTime, pluralise } from '../../utils/format.js';

export default function OrdersPage() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const date = params.get('date') || '';
  const openId = params.get('open') || '';
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const { showToast } = useToast();

  // Status filtering is done in the browser so the tab counts stay correct;
  // date filtering is done by the API (it reads that day's index in Redis).
  const { data: orders, setData: setOrders, loading, error, reload } = useFetch(async (signal) => {
    const result = await orderService.getAll({ date }, signal);
    setLastUpdated(new Date());
    return result;
  }, [date]);

  useInterval(() => reload({ quiet: true }), 20000);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
  };

  const { visible, counts, revenue } = useMemo(() => {
    if (!orders) return { visible: [], counts: {}, revenue: 0 };
    const term = search.trim().toLowerCase();
    const searched = orders.filter((order) => !term ||
      order.orderNumber.toLowerCase().includes(term) ||
      order.customerName.toLowerCase().includes(term) ||
      order.customerContact.toLowerCase().includes(term));

    const countMap = { '': searched.length };
    ORDER_STATUSES.forEach((s) => { countMap[s] = searched.filter((order) => order.status === s).length; });
    const shown = status ? searched.filter((order) => order.status === status) : searched;
    return { visible: shown, counts: countMap, revenue: shown.reduce((sum, order) => sum + Math.round(order.total * 100), 0) / 100 };
  }, [orders, search, status]);

  const openOrder = orders?.find((order) => order.id === openId) || null;

  // Opening an order linked from the dashboard that is not in the current list
  useEffect(() => {
    if (openId && orders && !openOrder && !date) updateParam('open', '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openId, orders]);

  const advance = async (order, nextStatus) => {
    setBusyId(order.id);
    try {
      const { data: updated, message } = await orderService.updateStatus(order.id, nextStatus);
      setOrders((current) => current.map((o) => (o.id === updated.id ? updated : o)));
      showToast(message || 'Order status updated successfully');
    } catch (err) {
      showToast(err.message || 'Unable to update order status', 'error');
      reload({ quiet: true });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="staff-page">
      <header className="staff-page__header">
        <div>
          <h1 className="staff-page__title">Orders</h1>
          <p className="muted">
            {lastUpdated ? `Updated ${formatTime(lastUpdated.toISOString())} · refreshes every 20 seconds` : 'Loading...'}
          </p>
        </div>
        <button type="button" className="btn btn--secondary btn--sm" onClick={() => reload({ quiet: true })}>Refresh</button>
      </header>

      <div className="tabs" role="group" aria-label="Filter by status">
        {['', ...ORDER_STATUSES].map((s) => (
          <button key={s || 'all'} type="button" className={`tab ${status === s ? 'is-active' : ''}`} aria-pressed={status === s} onClick={() => updateParam('status', s)}>
            {s || 'All'} <span className="tab__count">{counts[s] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="toolbar toolbar--spread">
        <div className="search-field search-field--compact">
          <label htmlFor="order-search" className="visually-hidden">Search orders</label>
          <input id="order-search" type="search" className="input input--sm" placeholder="Search order number, name or phone" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="toolbar">
          <label htmlFor="order-date" className="field__label field__label--inline">Date</label>
          <input id="order-date" type="date" className="input input--sm" value={date} onChange={(e) => updateParam('date', e.target.value)} />
          {date && <button type="button" className="btn btn--ghost btn--sm" onClick={() => updateParam('date', '')}>All dates</button>}
        </div>
      </div>

      {loading && !orders && <LoadingState message="Loading orders..." />}
      {error && !orders && <ErrorState title="Unable to load orders" error={error} onRetry={reload} />}
      {error && orders && <p className="notice notice--warning" role="alert">Could not refresh: {error.message}</p>}

      {orders && visible.length === 0 && (
        <EmptyState icon="🧾" title="No orders found">
          {orders.length === 0 ? 'Orders placed by customers will appear here.' : 'No orders match these filters.'}
        </EmptyState>
      )}

      {visible.length > 0 && (
        <>
          <p className="results-count">{pluralise(visible.length, 'order')} · {formatMoney(revenue)} total</p>
          <OrderTable orders={visible} onOpen={(order) => updateParam('open', order.id)} onAdvance={advance} busyId={busyId} />
        </>
      )}

      <Modal open={Boolean(openOrder)} title={openOrder ? `Order ${openOrder.orderNumber}` : ''} onClose={() => updateParam('open', '')} variant="drawer">
        {openOrder && <OrderDetails order={openOrder} onAdvance={advance} busy={busyId === openOrder.id} />}
      </Modal>
    </div>
  );
}

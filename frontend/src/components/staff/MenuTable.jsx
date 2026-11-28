import ProductArt from '../common/ProductArt.jsx';
import { formatMoney } from '../../utils/format.js';

export default function MenuTable({ items, onEdit, onDelete, onToggle, busyId }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">Item</th>
            <th scope="col">Category</th>
            <th scope="col" className="num">Price</th>
            <th scope="col">Availability</th>
            <th scope="col"><span className="visually-hidden">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td data-label="Item">
                <div className="item-cell">
                  <ProductArt item={item} className="item-cell__art" />
                  <div>
                    <span className="cell-strong">{item.name}</span>
                    <span className="cell-sub cell-truncate">{item.description}</span>
                  </div>
                </div>
              </td>
              <td data-label="Category">{item.category}</td>
              <td data-label="Price" className="num cell-strong">{formatMoney(item.price)}</td>
              <td data-label="Availability">
                <label className="switch switch--sm">
                  <input
                    type="checkbox"
                    checked={item.available}
                    disabled={busyId === item.id}
                    onChange={() => onToggle(item)}
                    aria-label={`${item.name} available to order`}
                  />
                  <span className="switch__track" aria-hidden="true" />
                  <span className={item.available ? 'text-success' : 'muted'}>{item.available ? 'Available' : 'Unavailable'}</span>
                </label>
              </td>
              <td className="cell-actions">
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => onEdit(item)} aria-label={`Edit ${item.name}`}>Edit</button>
                <button type="button" className="btn btn--danger-ghost btn--sm" onClick={() => onDelete(item)} aria-label={`Delete ${item.name}`}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

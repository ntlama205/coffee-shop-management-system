import ProductArt from '../common/ProductArt.jsx';
import QuantityControl from '../common/QuantityControl.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatMoney } from '../../utils/format.js';

export default function MenuCard({ item }) {
  const { quantityOf, addItem, setQuantity } = useCart();
  const { showToast } = useToast();
  const inCart = quantityOf(item.id);

  const add = () => {
    addItem(item);
    showToast(`${item.name} added to your cart`);
  };

  return (
    <article className={`menu-card ${item.available ? '' : 'is-unavailable'}`}>
      <div className="menu-card__art">
        <ProductArt item={item} />
        <span className="menu-card__category">{item.category}</span>
        {!item.available && <span className="menu-card__sold-out">Unavailable</span>}
      </div>

      <div className="menu-card__body">
        <div className="menu-card__heading">
          <h3 className="menu-card__name">{item.name}</h3>
          <span className="menu-card__price">{formatMoney(item.price)}</span>
        </div>
        <p className="menu-card__description">{item.description}</p>

        <div className="menu-card__footer">
          <span className={`availability ${item.available ? 'availability--yes' : 'availability--no'}`}>
            {item.available ? 'Available' : 'Not available today'}
          </span>

          {!item.available ? (
            <button type="button" className="btn btn--secondary btn--sm" disabled>Unavailable</button>
          ) : inCart > 0 ? (
            <QuantityControl value={inCart} onChange={(q) => setQuantity(item.id, q)} label={item.name} size="sm" />
          ) : (
            <button type="button" className="btn btn--primary btn--sm" onClick={add} aria-label={`Add ${item.name} to cart`}>
              Add to cart
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

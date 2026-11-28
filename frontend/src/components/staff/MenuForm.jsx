// Add / edit form for a menu item. The browser checks the obvious things first;
// the backend validates everything again and its field errors are shown here too.

import { useState } from 'react';
import ProductArt from '../common/ProductArt.jsx';

const EMPTY = { name: '', description: '', category: '', price: '', available: true, imageUrl: '' };

function checkLocally(values) {
  const errors = {};
  if (values.name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
  if (values.description.trim().length < 5) errors.description = 'Description must be at least 5 characters';
  if (!values.category) errors.category = 'Choose a category';
  const price = Number(values.price);
  if (values.price === '' || !Number.isFinite(price) || price <= 0) errors.price = 'Enter a price greater than 0';
  if (values.imageUrl && !/^https:\/\//i.test(values.imageUrl.trim())) errors.imageUrl = 'Image URL must start with https://';
  return errors;
}

export default function MenuForm({ id = 'menu-form', initial, categories, onSubmit, serverErrors = {} }) {
  const [values, setValues] = useState(() => (initial ? { ...EMPTY, ...initial, price: String(initial.price) } : EMPTY));
  const [errors, setErrors] = useState({});

  const shownErrors = { ...serverErrors, ...errors };

  const change = (field) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const submit = (event) => {
    event.preventDefault();
    const problems = checkLocally(values);
    setErrors(problems);
    if (Object.keys(problems).length > 0) return;

    onSubmit({
      name: values.name.trim(),
      description: values.description.trim(),
      category: values.category,
      price: Math.round(Number(values.price) * 100) / 100,
      available: values.available,
      imageUrl: values.imageUrl.trim()
    });
  };

  const fieldProps = (field) => ({
    id: `${id}-${field}`,
    'aria-invalid': Boolean(shownErrors[field]),
    'aria-describedby': shownErrors[field] ? `${id}-${field}-error` : undefined
  });

  const FieldError = ({ field }) => shownErrors[field]
    ? <p id={`${id}-${field}-error`} className="field__error">{shownErrors[field]}</p>
    : null;

  return (
    <form id={id} className="form-grid" onSubmit={submit} noValidate>
      <div className="menu-form__preview" aria-hidden="true">
        <ProductArt item={{ name: values.name || 'New item', category: values.category || 'Coffee', imageUrl: values.imageUrl }} />
      </div>

      <div className="field field--full">
        <label htmlFor={`${id}-name`} className="field__label">Name</label>
        <input className="input" maxLength={60} value={values.name} onChange={change('name')} {...fieldProps('name')} />
        <FieldError field="name" />
      </div>

      <div className="field field--full">
        <label htmlFor={`${id}-description`} className="field__label">Description</label>
        <textarea className="input" rows={3} maxLength={240} value={values.description} onChange={change('description')} {...fieldProps('description')} />
        <FieldError field="description" />
      </div>

      <div className="field">
        <label htmlFor={`${id}-category`} className="field__label">Category</label>
        <select className="input" value={values.category} onChange={change('category')} {...fieldProps('category')}>
          <option value="">Choose...</option>
          {categories.map((category) => <option key={category} value={category}>{category}</option>)}
        </select>
        <FieldError field="category" />
      </div>

      <div className="field">
        <label htmlFor={`${id}-price`} className="field__label">Price</label>
        <input className="input" type="number" inputMode="decimal" min="0.01" step="0.01" value={values.price} onChange={change('price')} {...fieldProps('price')} />
        <FieldError field="price" />
      </div>

      <div className="field field--full">
        <label htmlFor={`${id}-imageUrl`} className="field__label">Photo URL <span className="field__optional">(optional)</span></label>
        <input className="input" type="url" placeholder="https://..." value={values.imageUrl} onChange={change('imageUrl')} {...fieldProps('imageUrl')} />
        <p className="field__hint">Leave empty to use the illustrated artwork for the category.</p>
        <FieldError field="imageUrl" />
      </div>

      <label className="switch field--full">
        <input type="checkbox" checked={values.available} onChange={change('available')} />
        <span className="switch__track" aria-hidden="true" />
        <span>Available to order</span>
      </label>
    </form>
  );
}

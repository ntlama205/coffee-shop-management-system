import { Link } from 'react-router-dom';
import { EmptyState } from '../components/common/StateViews.jsx';

export default function NotFoundPage() {
  return (
    <div className="page container">
      <EmptyState icon="🧭" title="Page not found" action={<Link to="/" className="btn btn--primary">Back to home</Link>}>
        The page you are looking for does not exist or has moved.
      </EmptyState>
    </div>
  );
}

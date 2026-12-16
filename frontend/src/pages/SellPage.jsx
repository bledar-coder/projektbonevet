import { Plus } from 'lucide-react';
import { usePageTitle } from '../hooks/usePageTitle.js';
import ListingForm from '../components/ListingForm.jsx';

export default function SellPage() {
  usePageTitle('Sell an item');

  return (
    <div className="page sell-page">
      <div className="container">
        <div className="page-head">
          <span className="eyebrow eyebrow-plain">
            <Plus size={14} aria-hidden="true" /> New listing
          </span>
          <h1>What are you selling?</h1>
          <p>
            Fill in the details below and publish your listing in under a
            minute.
          </p>
        </div>

        <ListingForm mode="create" />
      </div>
    </div>
  );
}

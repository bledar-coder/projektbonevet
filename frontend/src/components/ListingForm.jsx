import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Eye,
  ImagePlus,
  Sparkles,
  Trash2,
  Upload
} from 'lucide-react';
import { api, uploadUrl } from '../lib/api.js';
import {
  CATEGORIES,
  CATEGORY_META,
  CONDITIONS,
  LISTING_LIMITS
} from '../lib/constants.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import ListingCard from './ListingCard.jsx';

const INITIAL_ERRORS = {};

function validate(values) {
  const errors = {};
  const title = values.title.trim();
  const description = values.description.trim();
  const price = Number(values.price);

  if (title.length < LISTING_LIMITS.titleMin || title.length > LISTING_LIMITS.titleMax) {
    errors.title = 'Title must be 3 to 80 characters';
  }

  if (!CATEGORIES.includes(values.category)) {
    errors.category = 'Choose a category';
  }

  if (!CONDITIONS.includes(values.item_condition)) {
    errors.item_condition = 'Choose a condition';
  }

  if (
    values.price.trim() === '' ||
    !Number.isFinite(price) ||
    price < 0 ||
    price > LISTING_LIMITS.priceMax
  ) {
    errors.price = 'Enter a valid price';
  }

  if (
    description.length < LISTING_LIMITS.descriptionMin ||
    description.length > LISTING_LIMITS.descriptionMax
  ) {
    errors.description = 'Description must be 10 to 2000 characters';
  }

  return errors;
}

export default function ListingForm({ mode = 'create', listing = null }) {
  const isEdit = mode === 'edit';
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [values, setValues] = useState(() => ({
    title: listing?.title || '',
    category: listing?.category || '',
    item_condition: listing?.item_condition || '',
    price:
      listing?.price !== undefined && listing?.price !== null
        ? String(listing.price)
        : '',
    description: listing?.description || ''
  }));

  const [errors, setErrors] = useState(INITIAL_ERRORS);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [existingImage, setExistingImage] = useState(listing?.image || null);
  const [removeExisting, setRemoveExisting] = useState(false);
  const [dragging, setDragging] = useState(false);

  const fileInputRef = useRef(null);
  const previewRef = useRef(null);

  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    },
    []
  );

  const clearError = (name) => {
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };

  const setValue = (name, value) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    clearError(name);
  };

  const handleChange = (event) => {
    setValue(event.target.name, event.target.value);
  };

  const replacePreview = (nextFile) => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);

    if (nextFile) {
      const url = URL.createObjectURL(nextFile);
      previewRef.current = url;
      setPreviewUrl(url);
    } else {
      previewRef.current = null;
      setPreviewUrl(null);
    }
  };

  const acceptFile = (nextFile) => {
    if (!nextFile) return;

    if (!LISTING_LIMITS.imageTypes.includes(nextFile.type)) {
      setErrors((prev) => ({
        ...prev,
        image: 'Only JPG, PNG, WEBP and GIF images are allowed'
      }));
      return;
    }

    if (nextFile.size > LISTING_LIMITS.imageMaxBytes) {
      setErrors((prev) => ({ ...prev, image: 'Image must be under 5 MB' }));
      return;
    }

    setFile(nextFile);
    replacePreview(nextFile);
    setRemoveExisting(false);
    clearError('image');
  };

  const handleFileInput = (event) => {
    acceptFile(event.target.files?.[0]);
    // Allow picking the same file again after removing it.
    event.target.value = '';
  };

  const clearImage = () => {
    setFile(null);
    replacePreview(null);
    clearError('image');

    if (existingImage) setRemoveExisting(true);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    acceptFile(event.dataTransfer.files?.[0]);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const nextErrors = validate(values);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      requestAnimationFrame(() => {
        const firstInvalid = document.querySelector(
          '.listing-form [aria-invalid="true"]'
        );
        firstInvalid?.focus?.();
        firstInvalid?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
      });
      return;
    }

    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('title', values.title.trim());
      formData.append('description', values.description.trim());
      formData.append('price', values.price.trim());
      formData.append('category', values.category);
      formData.append('item_condition', values.item_condition);

      if (file) formData.append('image', file);
      if (isEdit && removeExisting && !file) {
        formData.append('remove_image', 'true');
      }

      const saved = isEdit
        ? await api(`/listings/${listing.id}`, {
            method: 'PUT',
            formData
          })
        : await api('/listings', { method: 'POST', formData });

      toast.success(isEdit ? 'Your listing has been updated' : 'Your listing is live!');
      navigate(`/listings/${saved.id}`);
    } catch (err) {
      if (err.status === 401) {
        toast.error('Please log in to continue');
      } else {
        setFormError(err.message);
      }
      setSubmitting(false);
    }
  };

  const previewSource =
    previewUrl || (!removeExisting && existingImage ? uploadUrl(existingImage) : null);

  const previewListing = {
    id: 0,
    title: values.title.trim(),
    price: Number(values.price) || 0,
    category: CATEGORIES.includes(values.category) ? values.category : 'Other',
    item_condition: CONDITIONS.includes(values.item_condition)
      ? values.item_condition
      : 'Good',
    image: null,
    seller_name: user?.name || 'You',
    created_at: new Date().toISOString(),
    sold: false,
    favorited: false
  };

  return (
    <div className="sell-grid">
      <form
        className="listing-form card-surface"
        onSubmit={handleSubmit}
        noValidate
      >
        {formError && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <section className="form-section">
          <div className="form-section-head">
            <h2>Photo</h2>
            <p>One clear photo helps your item sell faster. Optional, but recommended.</p>
          </div>

          {previewSource ? (
            <div className={`photo-preview${dragging ? ' is-dragging' : ''}`}>
              <img src={previewSource} alt="Listing preview" />
              <div className="photo-preview-actions">
                <button
                  type="button"
                  className="btn btn-sm btn-white"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImagePlus size={15} /> {file ? 'Change photo' : 'Replace photo'}
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-danger-ghost"
                  onClick={clearImage}
                >
                  <Trash2 size={15} /> Remove
                </button>
              </div>
            </div>
          ) : (
            <div
              className={`upload-zone${dragging ? ' is-dragging' : ''}`}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
            >
              <div className="upload-icon" aria-hidden="true">
                <Upload size={24} />
              </div>
              <strong>Drag &amp; drop a photo here</strong>
              <span>
                or{' '}
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => fileInputRef.current?.click()}
                >
                  browse your files
                </button>
              </span>
              <small>JPG, PNG, WEBP or GIF · up to 5 MB</small>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept={LISTING_LIMITS.imageTypes.join(',')}
            className="visually-hidden-file"
            onChange={handleFileInput}
            tabIndex={-1}
            aria-hidden="true"
          />

          {errors.image && (
            <p className="field-error" role="alert">
              {errors.image}
            </p>
          )}
        </section>

        <section className="form-section">
          <div className="form-section-head">
            <h2>Details</h2>
            <p>Tell buyers what you're selling and why it's a great find.</p>
          </div>

          <div className="form-field">
            <div className="field-head">
              <label htmlFor="listing-title">Title</label>
              <span className="field-count">
                {values.title.length}/{LISTING_LIMITS.titleMax}
              </span>
            </div>
            <input
              id="listing-title"
              name="title"
              type="text"
              className={`input${errors.title ? ' has-error' : ''}`}
              value={values.title}
              onChange={handleChange}
              maxLength={LISTING_LIMITS.titleMax}
              placeholder="e.g. Calculus Textbook, 3rd Edition"
              autoComplete="off"
              aria-invalid={!!errors.title}
              aria-describedby={errors.title ? 'listing-title-error' : undefined}
            />
            {errors.title && (
              <p className="field-error" id="listing-title-error">
                {errors.title}
              </p>
            )}
          </div>

          <fieldset
            className="form-field fieldset-reset"
            aria-invalid={!!errors.category}
          >
            <legend>Category</legend>
            <div className="option-grid option-grid-cats">
              {CATEGORIES.map((category) => {
                const meta = CATEGORY_META[category];
                const Icon = meta.icon;
                const active = values.category === category;

                return (
                  <button
                    key={category}
                    type="button"
                    className={`option-tile${active ? ' is-active' : ''}`}
                    onClick={() => setValue('category', category)}
                    aria-pressed={active}
                  >
                    <span className={`option-icon cat-${meta.slug}`}>
                      <Icon size={19} aria-hidden="true" />
                    </span>
                    <span>{category}</span>
                  </button>
                );
              })}
            </div>
            {errors.category && <p className="field-error">{errors.category}</p>}
          </fieldset>

          <fieldset
            className="form-field fieldset-reset"
            aria-invalid={!!errors.item_condition}
          >
            <legend>Condition</legend>
            <div className="option-pills" role="group" aria-label="Condition">
              {CONDITIONS.map((condition) => {
                const active = values.item_condition === condition;

                return (
                  <button
                    key={condition}
                    type="button"
                    className={`pill-option${active ? ' is-active' : ''}`}
                    onClick={() => setValue('item_condition', condition)}
                    aria-pressed={active}
                  >
                    {condition}
                  </button>
                );
              })}
            </div>
            {errors.item_condition && (
              <p className="field-error">{errors.item_condition}</p>
            )}
          </fieldset>

          <div className="form-field">
            <div className="field-head">
              <label htmlFor="listing-price">Price</label>
            </div>
            <div className={`input-affix${errors.price ? ' has-error' : ''}`}>
              <span className="affix" aria-hidden="true">
                €
              </span>
              <input
                id="listing-price"
                name="price"
                type="number"
                inputMode="decimal"
                min="0"
                max={LISTING_LIMITS.priceMax}
                step="0.01"
                value={values.price}
                onChange={handleChange}
                placeholder="0.00"
                aria-invalid={!!errors.price}
                aria-describedby={
                  errors.price ? 'listing-price-error' : 'listing-price-hint'
                }
              />
            </div>
            {errors.price ? (
              <p className="field-error" id="listing-price-error">
                {errors.price}
              </p>
            ) : (
              <p className="field-hint" id="listing-price-hint">
                Set €0 if you want to give it away for free.
              </p>
            )}
          </div>

          <div className="form-field">
            <div className="field-head">
              <label htmlFor="listing-description">Description</label>
              <span className="field-count">
                {values.description.length}/{LISTING_LIMITS.descriptionMax}
              </span>
            </div>
            <textarea
              id="listing-description"
              name="description"
              rows={6}
              className={`input textarea${errors.description ? ' has-error' : ''}`}
              value={values.description}
              onChange={handleChange}
              maxLength={LISTING_LIMITS.descriptionMax}
              placeholder="Describe the item, its condition, any flaws, and where you can meet on campus…"
              aria-invalid={!!errors.description}
              aria-describedby={
                errors.description ? 'listing-description-error' : undefined
              }
            />
            {errors.description && (
              <p className="field-error" id="listing-description-error">
                {errors.description}
              </p>
            )}
          </div>
        </section>

        <div className="form-actions">
          <Link
            to={isEdit ? `/listings/${listing.id}` : '/browse'}
            className="btn btn-ghost btn-lg"
          >
            Cancel
          </Link>
          <button
            type="submit"
            className="btn btn-primary btn-lg btn-grow"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <span className="spinner spinner-sm" aria-hidden="true" />
                {isEdit ? 'Saving…' : 'Publishing…'}
              </>
            ) : isEdit ? (
              'Save changes'
            ) : (
              'Publish listing'
            )}
          </button>
        </div>
      </form>

      <aside className="sell-aside">
        <div className="preview-panel">
          <div className="preview-panel-head">
            <Eye size={16} aria-hidden="true" /> Live preview
          </div>
          <ListingCard
            listing={previewListing}
            preview
            imageSrc={previewSource}
          />
        </div>

        <div className="tips-panel">
          <h3>
            <Sparkles size={17} aria-hidden="true" /> Tips for a quick sale
          </h3>
          <ul>
            <li>Use natural light and keep the photo sharp.</li>
            <li>Be honest about the condition and any flaws.</li>
            <li>Check similar listings to price competitively.</li>
            <li>Mention easy pick-up spots near campus.</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}

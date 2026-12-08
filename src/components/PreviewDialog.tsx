import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from './Icon';
import type { FarmHouse } from '../data/workspace';

export type PreviewFormMode = 'record' | 'batch' | 'expense' | 'sale' | 'listing' | 'enquiry';
export type PreviewFormValues = Record<string, string>;

type PreviewDialogProps = {
  mode: PreviewFormMode;
  context?: { listingId: string; listingTitle: string } | null;
  houses: FarmHouse[];
  isSubmitting: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (mode: PreviewFormMode, values: PreviewFormValues) => Promise<void>;
};

function todayValue() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function PreviewDialog({ mode, context, houses, isSubmitting, error, onClose, onSubmit }: PreviewDialogProps) {
  const { t } = useTranslation();
  const [values, setValues] = useState<PreviewFormValues>({ date: todayValue() });
  const dialogRef = useRef<HTMLElement>(null);
  const title = t(`form.${mode}.title`);
  const noAvailableHouses = mode === 'batch' && houses.every((house) => house.batchId !== null);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    const firstInput = dialog?.querySelector<HTMLElement>('input:not([type="file"]), select, textarea');
    firstInput?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]'));
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previousFocus?.focus();
    };
  }, [onClose]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSubmit(mode, values);
  }

  function input(key: string, labelKey: string, type = 'text', required = true, placeholder?: string) {
    const isCount = key === 'chicks' || key === 'sampleCount' ||
      (key === 'quantity' && (mode === 'sale' || mode === 'listing' || ['mortality', 'removal'].includes(values.type ?? '')));
    const min = type !== 'number' ? undefined : isCount ? '1' : '0.01';
    return (
      <label className="form-field" key={key}>
        <span>{t(labelKey)}{required && <span className="required-mark"> *</span>}</span>
        <input
          required={required}
          type={type}
          min={min}
          step={type === 'number' && isCount ? '1' : type === 'number' ? 'any' : undefined}
          placeholder={placeholder}
          value={values[key] ?? ''}
          onChange={(event) => setValues((current) => ({ ...current, [key]: event.target.value }))}
        />
      </label>
    );
  }

  function select(key: string, labelKey: string, options: Array<[string, string]>, required = true) {
    return (
      <label className="form-field" key={key}>
        <span>{t(labelKey)}{required && <span className="required-mark"> *</span>}{!required && <span className="optional-mark"> {t('optional')}</span>}</span>
        <select
          required={required}
          value={values[key] ?? ''}
          onChange={(event) => setValues((current) => ({ ...current, [key]: event.target.value }))}
        >
          <option value="" disabled>{t('form.choose')}</option>
          {options.map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}
        </select>
      </label>
    );
  }

  function textarea(key: string, labelKey: string, required = true, placeholder?: string) {
    return (
      <label className="form-field" key={key}>
        <span>{t(labelKey)}{required && <span className="required-mark"> *</span>}</span>
        <textarea
          required={required}
          rows={4}
          placeholder={placeholder}
          value={values[key] ?? ''}
          onChange={(event) => setValues((current) => ({ ...current, [key]: event.target.value }))}
        />
      </label>
    );
  }

  return (
    <div className="dialog-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section ref={dialogRef} className="preview-dialog" role="dialog" aria-modal="true" aria-labelledby="preview-dialog-title">
        <div className="dialog-heading">
          <div>
            <p className="eyebrow">{t('demoOnly')}</p>
            <h2 id="preview-dialog-title">{title}</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label={t('close')}>
            <Icon name="close" />
          </button>
        </div>
        <p className="dialog-description">{t(`form.${mode}.description`)}</p>
        <form className="dialog-form" onSubmit={submit}>
          {mode === 'record' && (
            <>
              {select('type', 'form.recordType', [
                ['mortality', 'record.losses'],
                ['removal', 'record.removal'],
                ['feed_purchase', 'record.feedPurchase'],
                ['feed', 'record.feed'],
                ['weight', 'record.weight'],
                ['health', 'record.health'],
                ['water', 'record.water'],
                ['note', 'record.note'],
              ])}
              {input('date', 'form.date', 'date')}
              {values.type === 'feed_purchase' && (
                <>
                  {input('feedType', 'form.feedType')}
                  {input('supplier', 'form.supplier')}
                </>
              )}
              {values.type === 'health' && select('healthActivity', 'form.healthActivity', [
                ['vaccination', 'form.vaccination'],
                ['treatment', 'form.treatment'],
                ['observation', 'form.observation'],
                ['veterinary', 'form.veterinary'],
              ])}
              <div className="form-grid">
                {input('quantity', values.type === 'weight' ? 'form.averageWeight' : 'form.quantity', 'number', !['note', 'health'].includes(values.type ?? ''))}
                {input('unit', 'form.unit', 'text', !['note', 'health'].includes(values.type ?? ''), t('form.unitExample'))}
              </div>
              {values.type === 'weight' && input('sampleCount', 'form.sampleCount', 'number')}
              {values.type === 'feed_purchase' && (
                <div className="form-grid">
                  {input('unitPrice', 'form.unitPriceUgx', 'number')}
                  {input('totalAmount', 'form.amountUgx', 'number')}
                </div>
              )}
              {input('notes', 'form.notes', 'text', values.type === 'health', t('form.optionalNotes'))}
            </>
          )}
          {mode === 'batch' && (
            <>
              {input('name', 'form.batchName')}
              {input('date', 'form.placementDate', 'date')}
              <div className="form-grid">
                {input('chicks', 'form.initialChicks', 'number')}
                {select('house', 'form.house', houses.filter((house) => !house.batchId).map((house) => [house.id, house.name]))}
              </div>
              {noAvailableHouses && <p className="form-field-note" role="status">{t('form.noAvailableHouses')}</p>}
              {input('strain', 'form.strain', 'text', false)}
              {input('supplier', 'form.supplier', 'text', false)}
              {input('targetSaleDate', 'form.targetSaleDate', 'date', false)}
            </>
          )}
          {mode === 'expense' && (
            <>
              {select('category', 'form.category', [
                ['feed', 'record.feed'],
                ['transport', 'form.transport'],
                ['labour', 'form.labour'],
                ['other', 'form.other'],
              ])}
              {input('date', 'form.date', 'date')}
              {input('amount', 'form.amountUgx', 'number')}
              {input('description', 'form.description')}
              <label className="form-field">
                <span>{t('form.receipt')} <span className="optional-mark">{t('optional')}</span></span>
                <input type="file" accept="image/*,application/pdf" onChange={(event) => setValues((current) => ({
                  ...current,
                  receipt: Array.from(event.target.files ?? []).map((file) => file.name).join(', '),
                }))} />
                <small>{t('form.receiptHint')}</small>
              </label>
            </>
          )}
          {mode === 'sale' && (
            <>
              {input('date', 'form.date', 'date')}
              <div className="form-grid">
                {input('quantity', 'form.quantityBirds', 'number')}
                {input('price', 'form.pricePerBirdUgx', 'number')}
              </div>
              <div className="form-grid">
                {select('weightBasis', 'form.weightBasis', [['live', 'form.liveWeight'], ['dressed', 'form.dressedWeight']], false)}
                {input('totalWeight', 'form.totalWeightKg', 'number', false)}
              </div>
              {input('revenue', 'form.totalRevenueUgx', 'number')}
              {input('buyer', 'form.buyerReference', 'text', false)}
              {select('payment', 'form.paymentStatus', [['pending', 'form.pending'], ['paid', 'form.paid']])}
            </>
          )}
          {mode === 'listing' && (
            <>
              {input('title', 'form.listingTitle')}
              <div className="form-grid">
                {input('quantity', 'form.quantityBirds', 'number')}
                {input('price', 'form.listingPriceUgx', 'number')}
              </div>
              <div className="form-grid">
                {input('location', 'form.location')}
                {input('availability', 'form.availableFrom', 'date')}
              </div>
              {select('priceBasis', 'market.priceBasis', [
                ['bird', 'market.basisPerBird'],
                ['kg-live', 'market.basisPerKgLive'],
                ['kg-dressed', 'market.basisPerKgDressed'],
              ])}
              {input('weight', 'form.averageWeightKg', 'number', false)}
              <label className="form-field">
                <span>{t('form.photos')} <span className="optional-mark">{t('optional')}</span></span>
                <input type="file" accept="image/*" multiple onChange={(event) => setValues((current) => ({
                  ...current,
                  photos: Array.from(event.target.files ?? []).map((file) => file.name).join(', '),
                }))} />
                <small>{t('form.photosHint')}</small>
              </label>
            </>
          )}
          {mode === 'enquiry' && (
            <>
              {context && <div className="dialog-listing-context"><span>{t('form.listingContext')}</span><strong>{context.listingTitle}</strong></div>}
              {input('name', 'form.yourName')}
              {input('contact', 'form.contactDetails')}
              {textarea('message', 'form.message', true, t('form.messagePlaceholder'))}
            </>
          )}
          <div className="dialog-notice">
            <Icon name="activity" size={16} />
            <span>{t('form.localOnly')}</span>
          </div>
          {error && <p className="dialog-error" role="alert">{t('form.actionFailed')}: {error}</p>}
          <div className="dialog-actions">
            <button type="button" className="button button-secondary" onClick={onClose} disabled={isSubmitting}>{t('cancel')}</button>
            <button type="submit" className="button button-primary" disabled={isSubmitting || noAvailableHouses}>{isSubmitting ? t('saving') : t('form.previewAction')}</button>
          </div>
        </form>
      </section>
    </div>
  );
}

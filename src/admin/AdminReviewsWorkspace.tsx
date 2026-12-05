import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  MessageSquare,
  Plus,
  Search,
  Send,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { ManagedReview, Product, ReviewStatus } from '../types/marketplace';
import { ResilientImage } from '../components/ResilientImage';
import { CustomSelect } from '../components/CustomSelect';

interface AdminReviewsWorkspaceProps {
  reviews: ManagedReview[];
  allProducts: Product[];
  onUpdateStatus: (reviewId: string, status: ReviewStatus) => void;
  onReplyReview: (reviewId: string, replyText: string) => void;
  onDeleteReview: (reviewId: string) => void;
  onCreateVerifiedReview: (input: {
    productId: string;
    author: string;
    rating: number;
    comment: string;
    status: ReviewStatus;
  }) => void;
}

const STATUS_META: Record<
  ReviewStatus,
  { label: string; badgeClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  published: {
    label: 'Published',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
  },
  pending: {
    label: 'Pending',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Clock,
  },
  hidden: {
    label: 'Hidden',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    icon: EyeOff,
  },
};

export const AdminReviewsWorkspace: React.FC<AdminReviewsWorkspaceProps> = ({
  reviews,
  allProducts,
  onUpdateStatus,
  onReplyReview,
  onDeleteReview,
  onCreateVerifiedReview,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ReviewStatus>('all');
  const [ratingFilter, setRatingFilter] = useState<number>(0); // 0 = all
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Add Verified Review Modal / Inline Drawer State
  const [showAddForm, setShowAddForm] = useState(false);
  const [newProductId, setNewProductId] = useState<string>(allProducts[0]?.id || '');
  const [newAuthor, setNewAuthor] = useState('');
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');
  const [newStatus, setNewStatus] = useState<ReviewStatus>('published');

  const stats = useMemo(() => {
    const total = reviews.length;
    const published = reviews.filter((r) => r.status === 'published').length;
    const pending = reviews.filter((r) => r.status === 'pending').length;
    const hidden = reviews.filter((r) => r.status === 'hidden').length;
    const replied = reviews.filter((r) => Boolean(r.adminReply?.trim())).length;
    const avg =
      total > 0 ? reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / total : 0;

    const byStars: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of reviews) {
      const clamped = Math.min(5, Math.max(1, Math.round(r.rating)));
      byStars[clamped] = (byStars[clamped] || 0) + 1;
    }

    return { total, published, pending, hidden, replied, avg, byStars };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reviews.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (ratingFilter > 0 && Math.round(r.rating) !== ratingFilter) return false;
      if (q) {
        const haystack = `${r.productName} ${r.productBrand} ${r.author} ${r.comment} ${
          r.customerId || ''
        } ${r.adminReply || ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [reviews, searchQuery, statusFilter, ratingFilter]);

  const handleOpenReply = (rev: ManagedReview) => {
    setReplyingId(rev.id);
    setReplyDraft(rev.adminReply || '');
  };

  const handleSubmitReply = (reviewId: string) => {
    onReplyReview(reviewId, replyDraft.trim());
    setReplyingId(null);
    setReplyDraft('');
  };

  const handleSubmitNewReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProductId || !newAuthor.trim() || !newComment.trim()) return;
    onCreateVerifiedReview({
      productId: newProductId,
      author: newAuthor.trim(),
      rating: newRating,
      comment: newComment.trim(),
      status: newStatus,
    });
    setNewAuthor('');
    setNewComment('');
    setNewRating(5);
    setNewStatus('published');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Average Rating
          </p>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
              {stats.avg.toFixed(1)}
            </span>
            <span className="inline-flex items-center gap-0.5 text-amber-400">
              <Star className="w-4 h-4 fill-amber-400" />
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            Across {stats.total} {stats.total === 1 ? 'review' : 'reviews'}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Published</p>
          <p className="font-display text-2xl font-extrabold text-emerald-600 tabular-nums mt-1.5">
            {stats.published}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Visible on storefront</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Pending Review
          </p>
          <p className="font-display text-2xl font-extrabold text-amber-600 tabular-nums mt-1.5">
            {stats.pending}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Awaiting moderation</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Hidden</p>
          <p className="font-display text-2xl font-extrabold text-slate-700 tabular-nums mt-1.5">
            {stats.hidden}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Unpublished from site</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 col-span-2 lg:col-span-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Store Replies
          </p>
          <p className="font-display text-2xl font-extrabold text-[#1D4ED8] tabular-nums mt-1.5">
            {stats.replied}
          </p>
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {stats.total > 0 ? Math.round((stats.replied / stats.total) * 100) : 0}% response rate
          </p>
        </div>
      </div>

      {/* Rating Distribution & Quick Add Review Trigger */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold text-slate-900">
              Rating Distribution (Click a star row to filter)
            </p>
            {ratingFilter > 0 && (
              <button
                type="button"
                onClick={() => setRatingFilter(0)}
                className="text-[11px] font-bold text-[#1D4ED8] hover:underline cursor-pointer"
              >
                Clear star filter
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = stats.byStars[star] || 0;
              const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
              const active = ratingFilter === star;
              return (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRatingFilter((prev) => (prev === star ? 0 : star))}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'border-[#1D4ED8] bg-blue-50/70 ring-2 ring-[#1D4ED8]/15'
                      : 'border-slate-200 bg-[#F4F8FF] hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <span>{star}</span>
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {count}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#1D4ED8] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="h-11 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
        >
          {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showAddForm ? 'Close Form' : 'Add Verified Review'}</span>
        </button>
      </div>

      {/* Inline Add Verified Customer Review Form */}
      {showAddForm && (
        <form
          onSubmit={handleSubmitNewReview}
          className="bg-white rounded-2xl border border-blue-200 p-5 sm:p-6 space-y-4 shadow-sm"
        >
          <div>
            <h3 className="font-display text-base font-extrabold text-slate-900">
              Log a Verified Buyer Review
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Publish feedback collected from Abidjan showroom or WhatsApp buyers directly onto a
              product page.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="lg:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Product</label>
              <CustomSelect
                value={newProductId}
                onChange={setNewProductId}
                options={allProducts.map((p) => ({
                  value: p.id,
                  label: `${p.brand} — ${p.name}`,
                }))}
                ariaLabel="Select product for review"
                sheetTitle="Select Product"
                className="w-full h-10 px-3 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs font-semibold text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Customer Name
              </label>
              <input
                type="text"
                required
                value={newAuthor}
                onChange={(e) => setNewAuthor(e.target.value)}
                placeholder="e.g. Aminata K."
                className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Rating</label>
              <CustomSelect
                value={String(newRating)}
                onChange={(v) => setNewRating(Number(v))}
                options={[
                  { value: '5', label: '5 Stars — Outstanding' },
                  { value: '4', label: '4 Stars — Very Good' },
                  { value: '3', label: '3 Stars — Solid' },
                  { value: '2', label: '2 Stars — Fair' },
                  { value: '1', label: '1 Star — Poor' },
                ]}
                ariaLabel="Select star rating"
                sheetTitle="Select Star Rating"
                className="w-full h-10 px-3 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs font-semibold text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-end">
            <div className="lg:col-span-9">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Review Comment
              </label>
              <textarea
                required
                rows={2}
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Enter customer review comment..."
                className="w-full p-3 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
            <div className="lg:col-span-3 space-y-2">
              <CustomSelect
                value={newStatus}
                onChange={(v) => setNewStatus(v as ReviewStatus)}
                options={[
                  { value: 'published', label: 'Publish Immediately' },
                  { value: 'pending', label: 'Save as Pending' },
                ]}
                ariaLabel="Initial review status"
                sheetTitle="Initial Status"
                className="w-full h-10 px-3 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs font-semibold text-slate-800"
              />
              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save Review</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by product, brand, customer name, or comment..."
            className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: `All (${stats.total})` },
              { id: 'published', label: `Published (${stats.published})` },
              { id: 'pending', label: `Pending (${stats.pending})` },
              { id: 'hidden', label: `Hidden (${stats.hidden})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`h-9 px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-[#1D4ED8] text-white'
                  : 'bg-[#F4F8FF] text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Reviews List */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span className="font-semibold tabular-nums">
            Showing {filteredReviews.length} of {reviews.length} customer reviews
          </span>
          <span className="hidden sm:inline">
            Changes sync live to every product page on the storefront
          </span>
        </div>

        {filteredReviews.length === 0 ? (
          <div className="p-12 text-center">
            <MessageSquare className="w-9 h-9 text-slate-300 mx-auto mb-3" />
            <p className="font-display text-base font-bold text-slate-900">
              No reviews match your current filters
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Clear the search or status filter, or add a verified buyer review above.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredReviews.map((rev) => {
              const sMeta = STATUS_META[rev.status];
              const StatusIcon = sMeta.icon;
              const isReplying = replyingId === rev.id;
              const isConfirmDelete = confirmDeleteId === rev.id;

              return (
                <div key={rev.id} className="p-5 hover:bg-[#F4F8FF]/60 transition-colors space-y-3.5">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    {/* Left: Product + Review Content */}
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <a
                        href={`/?product=${encodeURIComponent(rev.productId)}`}
                        title="Open product on storefront"
                        className="w-14 h-14 rounded-xl bg-[#F4F8FF] border border-slate-200 overflow-hidden shrink-0 block"
                      >
                        <ResilientImage
                          src={rev.productImage}
                          alt={rev.productName}
                          className="w-full h-full object-cover"
                        />
                      </a>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-bold ${sMeta.badgeClass}`}
                          >
                            <StatusIcon className="w-3 h-3" />
                            <span>{sMeta.label}</span>
                          </span>
                          <a
                            href={`/?product=${encodeURIComponent(rev.productId)}`}
                            className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-900 hover:text-[#1D4ED8] transition-colors truncate"
                          >
                            <span className="text-[#1D4ED8] font-bold">{rev.productBrand}</span>
                            <span>·</span>
                            <span className="truncate">{rev.productName}</span>
                            <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                          </a>
                        </div>

                        {/* Stars + Author + Date */}
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                          <span className="inline-flex items-center gap-0.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3.5 h-3.5 ${
                                  i < rev.rating
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-slate-200'
                                }`}
                              />
                            ))}
                          </span>
                          <span className="font-bold text-slate-900">{rev.author}</span>
                          {rev.verifiedPurchase && (
                            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-700">
                              <BadgeCheck className="w-3.5 h-3.5" />
                              <span>Verified</span>
                            </span>
                          )}
                          {rev.customerId && (
                            <span className="font-mono text-[10.5px] text-slate-500">
                              {rev.customerId}
                            </span>
                          )}
                          <span className="text-slate-400 tabular-nums">{rev.date}</span>
                        </div>

                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                          {rev.comment}
                        </p>

                        {/* Existing Official Store Reply */}
                        {rev.adminReply && !isReplying && (
                          <div className="mt-2.5 rounded-xl bg-blue-50/70 border border-blue-200/80 px-3.5 py-2.5">
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="text-[11px] font-extrabold text-[#1D4ED8]">
                                Official Store Reply
                              </span>
                              {rev.adminReplyDate && (
                                <span className="text-[10.5px] text-slate-400 tabular-nums">
                                  {rev.adminReplyDate}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-700 leading-relaxed">
                              {rev.adminReply}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right: Moderation Actions */}
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {rev.status !== 'published' && (
                        <button
                          type="button"
                          onClick={() => onUpdateStatus(rev.id, 'published')}
                          className="h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Publish</span>
                        </button>
                      )}
                      {rev.status !== 'hidden' && (
                        <button
                          type="button"
                          onClick={() => onUpdateStatus(rev.id, 'hidden')}
                          className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Hide</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleOpenReply(rev)}
                        className="h-8 px-2.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-[#1D4ED8] hover:text-white text-[#1D4ED8] text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>{rev.adminReply ? 'Edit Reply' : 'Reply'}</span>
                      </button>

                      {isConfirmDelete ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteReview(rev.id);
                              setConfirmDeleteId(null);
                            }}
                            className="h-8 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="h-8 px-2 rounded-lg border border-slate-200 bg-white text-slate-600 text-[11px] font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(rev.id)}
                          aria-label={`Delete review by ${rev.author}`}
                          className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-400 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Inline Admin Reply Editor */}
                  {isReplying && (
                    <div className="pl-0 lg:pl-[70px]">
                      <div className="rounded-xl bg-[#F4F8FF] border border-slate-200 p-3.5 space-y-2.5">
                        <label className="block text-[11px] font-bold text-slate-700">
                          Official Store Response to {rev.author}
                        </label>
                        <textarea
                          rows={2}
                          value={replyDraft}
                          onChange={(e) => setReplyDraft(e.target.value)}
                          placeholder="Thank the customer or provide helpful support information..."
                          className="w-full p-2.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSubmitReply(rev.id)}
                            className="h-8 px-3.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Save Reply</span>
                          </button>
                          {rev.adminReply && (
                            <button
                              type="button"
                              onClick={() => {
                                onReplyReview(rev.id, '');
                                setReplyingId(null);
                                setReplyDraft('');
                              }}
                              className="h-8 px-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold cursor-pointer"
                            >
                              Remove Reply
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setReplyingId(null);
                              setReplyDraft('');
                            }}
                            className="h-8 px-3 rounded-lg border border-slate-200 bg-white text-slate-600 text-xs font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

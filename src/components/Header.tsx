import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  User,
  Heart,
  ShoppingCart,
  Menu,
  ChevronDown,
  Truck,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { CATEGORIES } from '../data/catalog';
import { CategoryId } from '../types/store';
import { CustomSelect } from './CustomSelect';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedCategory: CategoryId;
  onSelectCategory: (cat: CategoryId) => void;
  activeNav: 'home' | 'shop' | 'deals' | 'new' | 'brands';
  onSelectNav: (nav: 'home' | 'shop' | 'deals' | 'new' | 'brands') => void;
  cartCount: number;
  wishlistCount: number;
  userEmail: string | null;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenAccount: () => void;
  onOpenTrackOrder: () => void;
  onOpenSupport: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onSelectCategory,
  activeNav,
  onSelectNav,
  cartCount,
  wishlistCount,
  userEmail,
  onOpenCart,
  onOpenWishlist,
  onOpenAccount,
  onOpenTrackOrder,
  onOpenSupport,
}) => {
  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [region, setRegion] = useState<'EN' | 'EU'>('EN');
  const catMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (catMenuRef.current && !catMenuRef.current.contains(e.target as Node)) {
        setCatMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = document.getElementById('catalog-section');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="w-full sticky top-0 z-40 shadow-sm">
      {/* Top Utility Strip */}
      <div className="bg-[#070B14] text-slate-300 border-b border-white/10 text-[12px]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-9 flex items-center justify-between gap-4">
          <div className="hidden md:flex items-center gap-6">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Truck className="w-3.5 h-3.5 text-slate-400" />
              Free Shipping on Orders Over $99
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
              30-Day Easy Returns
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
              2-Year Hardware Warranty
            </span>
          </div>
          <span className="md:hidden text-xs truncate">Free Shipping Over $99 · 2-Year Warranty</span>

          <div className="flex items-center gap-5 shrink-0">
            <button
              type="button"
              onClick={onOpenSupport}
              className="hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              Support
            </button>
            <button
              type="button"
              onClick={onOpenTrackOrder}
              className="hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={() => setRegion((prev) => (prev === 'EN' ? 'EU' : 'EN'))}
              className="inline-flex items-center gap-1 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              aria-label="Toggle storefront region"
            >
              <span>{region === 'EN' ? 'EN / USD' : 'EU / EUR'}</span>
              <ChevronDown className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Header Row */}
      <div className="bg-[#0B1220] text-white">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4 lg:gap-8">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              onSelectNav('home');
              onSelectCategory('all');
              onSearchChange('');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-display text-2xl font-extrabold tracking-tight whitespace-nowrap shrink-0 cursor-pointer flex items-center"
          >
            <span className="text-white">Arc</span>
            <span className="text-[#3B82F6]">Gear</span>
          </button>

          {/* Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:flex flex-1 max-w-2xl bg-white rounded-md overflow-hidden h-10 border border-slate-200 focus-within:ring-2 focus-within:ring-[#3B82F6]"
          >
            <CustomSelect
              ariaLabel="Filter by category"
              sheetKicker="Department"
              sheetTitle="Filter by Category"
              value={selectedCategory}
              onChange={(val) => {
                onSelectCategory(val as CategoryId);
                const target = document.getElementById('catalog-section');
                if (target) target.scrollIntoView({ behavior: 'smooth' });
              }}
              options={[
                { value: 'all', label: 'All Categories' },
                ...CATEGORIES.map((cat) => ({ value: cat.id, label: cat.name })),
              ]}
              className="bg-slate-50 text-slate-700 text-xs font-medium px-3 border-r border-slate-200 shrink-0 h-full rounded-none"
              align="left"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search keyboards, OLED monitors, drones, studio mics..."
              className="flex-1 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-white"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="px-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              aria-label="Search products"
              className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-4 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>

          {/* Right User Actions */}
          <div className="flex items-center gap-4 sm:gap-6 shrink-0">
            <button
              type="button"
              onClick={onOpenAccount}
              className="flex items-center gap-2 text-left hover:text-blue-400 transition-colors cursor-pointer"
            >
              <User className="w-5 h-5 text-slate-300 shrink-0" />
              <div className="hidden sm:block leading-tight">
                <span className="block text-[11px] text-slate-400">
                  {userEmail ? 'Signed In' : 'Sign In'}
                </span>
                <span className="block text-xs font-semibold text-white whitespace-nowrap max-w-[110px] truncate">
                  {userEmail ? userEmail.split('@')[0] : 'My Account'}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenWishlist}
              className="relative flex items-center gap-2 hover:text-blue-400 transition-colors cursor-pointer"
              aria-label={`Open wishlist (${wishlistCount} items)`}
            >
              <div className="relative">
                <Heart className="w-5 h-5 text-slate-300" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-2 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-[#2563EB] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {wishlistCount}
                  </span>
                )}
              </div>
              <span className="hidden lg:inline text-xs font-semibold text-white whitespace-nowrap">
                Wishlist
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              className="relative flex items-center gap-2 hover:text-blue-400 transition-colors cursor-pointer"
              aria-label={`Open shopping cart (${cartCount} items)`}
            >
              <div className="relative">
                <ShoppingCart className="w-5 h-5 text-slate-300" />
                {cartCount > 0 && (
                  <span className="absolute -top-2 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-[#2563EB] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {cartCount}
                  </span>
                )}
              </div>
              <span className="hidden lg:inline text-xs font-semibold text-white whitespace-nowrap">
                Cart
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden p-1.5 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="md:hidden px-4 pb-3">
          <form
            onSubmit={handleSearchSubmit}
            className="flex bg-white rounded-md overflow-hidden h-9 border border-slate-200"
          >
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search hardware..."
              className="flex-1 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search"
              className="bg-[#2563EB] text-white px-3 flex items-center justify-center"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Secondary Navigation Row */}
      <nav className="bg-[#0E1729] text-slate-300 border-t border-white/5 border-b border-white/10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-11 flex items-center gap-6 sm:gap-8 text-[13px]">
          {/* Categories Dropdown */}
          <div className="relative" ref={catMenuRef}>
            <button
              type="button"
              onClick={() => setCatMenuOpen((prev) => !prev)}
              className="flex items-center gap-2 font-semibold text-white hover:text-blue-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2"
            >
              <Menu className="w-4 h-4" />
              <span>Categories</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  catMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {catMenuOpen && (
              <div className="absolute left-0 top-full mt-1 w-64 bg-white text-slate-900 rounded-xl shadow-xl border border-slate-200 py-2 z-50">
                <button
                  type="button"
                  onClick={() => {
                    onSelectCategory('all');
                    setCatMenuOpen(false);
                    document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className={`w-full px-4 py-2 text-left text-xs font-semibold flex items-center justify-between hover:bg-slate-50 cursor-pointer ${
                    selectedCategory === 'all' ? 'text-blue-600 bg-blue-50/60' : 'text-slate-700'
                  }`}
                >
                  <span>All Hardware</span>
                  <span className="text-slate-400 font-normal">10 items</span>
                </button>
                <div className="my-1 border-t border-slate-100" />
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      onSelectCategory(cat.id);
                      setCatMenuOpen(false);
                      document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className={`w-full px-4 py-2 text-left text-xs font-medium flex items-center justify-between hover:bg-slate-50 cursor-pointer ${
                      selectedCategory === cat.id ? 'text-blue-600 bg-blue-50/60 font-semibold' : 'text-slate-700'
                    }`}
                  >
                    <span>{cat.name}</span>
                    <span className="text-slate-400 tabular-nums">{cat.itemCount}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Primary Single-Line Nav Links */}
          <div className="hidden md:flex items-center gap-6">
            <button
              type="button"
              onClick={() => {
                onSelectNav('home');
                onSelectCategory('all');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`whitespace-nowrap shrink-0 font-medium transition-colors cursor-pointer ${
                activeNav === 'home' ? 'text-[#3B82F6]' : 'hover:text-white'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectNav('shop');
                document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className={`whitespace-nowrap shrink-0 font-medium transition-colors cursor-pointer ${
                activeNav === 'shop' ? 'text-[#3B82F6]' : 'hover:text-white'
              }`}
            >
              Shop
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectNav('deals');
                document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className={`whitespace-nowrap shrink-0 font-medium transition-colors cursor-pointer ${
                activeNav === 'deals' ? 'text-[#3B82F6]' : 'hover:text-white'
              }`}
            >
              Deals
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectNav('new');
                document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className={`whitespace-nowrap shrink-0 font-medium transition-colors cursor-pointer ${
                activeNav === 'new' ? 'text-[#3B82F6]' : 'hover:text-white'
              }`}
            >
              New Arrivals
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectNav('brands');
                document.getElementById('brands-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className={`whitespace-nowrap shrink-0 font-medium transition-colors cursor-pointer ${
                activeNav === 'brands' ? 'text-[#3B82F6]' : 'hover:text-white'
              }`}
            >
              Brands
            </button>
            <button
              type="button"
              onClick={onOpenSupport}
              className="whitespace-nowrap shrink-0 font-medium hover:text-white transition-colors cursor-pointer"
            >
              Contact Us
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#0B1220] border-t border-white/10 px-4 py-3 flex flex-col gap-2 text-sm">
            {[
              { id: 'home' as const, label: 'Home', target: null },
              { id: 'shop' as const, label: 'Shop All', target: 'catalog-section' },
              { id: 'deals' as const, label: 'Weekly Deals', target: 'catalog-section' },
              { id: 'new' as const, label: 'New Arrivals', target: 'catalog-section' },
              { id: 'brands' as const, label: 'Brands', target: 'brands-section' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectNav(item.id);
                  setMobileMenuOpen(false);
                  if (item.target) {
                    document.getElementById(item.target)?.scrollIntoView({ behavior: 'smooth' });
                  } else {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }}
                className={`text-left py-1.5 font-medium ${
                  activeNav === item.id ? 'text-[#3B82F6]' : 'text-slate-300'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenSupport();
              }}
              className="text-left py-1.5 font-medium text-slate-300"
            >
              Contact Us
            </button>
          </div>
        )}
      </nav>
    </header>
  );
};

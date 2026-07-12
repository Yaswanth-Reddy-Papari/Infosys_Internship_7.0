import React, { useState, useEffect, useRef } from 'react';
import { 
  Calculator, PackageOpen, Cpu, FileDown, ShieldCheck, Trophy, 
  Clock, Zap, ListCollapse, Search, Star, DollarSign, Calendar, 
  HelpCircle, ThumbsUp, ShoppingBag, ArrowRightLeft, BadgePercent,
  Sliders, Info, HelpCircle as HelpIcon
} from 'lucide-react';
import { getApiUrl } from '../config';

const Predictor = ({ categories = [], dashboardStats, showToast }) => {
  const [predictionMode, setPredictionMode] = useState('best'); // 'best', 'single'
  const [selectedModel, setSelectedModel] = useState('XGBoost Regressor');
  const [comparePrediction, setComparePrediction] = useState(false);

  // Category and Product States
  const [selectedCategoryObj, setSelectedCategoryObj] = useState(null);
  const [categoryProducts, setCategoryProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);

  const dropdownRef = useRef(null);

  const [formData, setFormData] = useState({
    category: '',
    weight: '500',
    length: '20',
    height: '10',
    width: '15',
    photos: '3',
    freight: '15.50',
    name_length: '40',
    description_length: '250'
  });

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const modelsList = [
    "Linear Regression",
    "Decision Tree",
    "Random Forest",
    "Extra Trees",
    "Gradient Boosting",
    "XGBoost Regressor",
    "CatBoost Regressor",
    "LightGBM Regressor"
  ];

  // Detailed Tooltips Dictionary
  const tooltips = {
    category: "The product category in English. Determines category-specific baseline metrics.",
    weight: "Physical product mass in grams. Heavy products incur higher transport fees.",
    freight: "Logistics and shipping value paid. Impacts pricing targets directly.",
    length: "Simulated length dimension of the item in centimeters.",
    height: "Simulated height dimension of the item in centimeters.",
    width: "Simulated width dimension of the item in centimeters.",
    photos: "Number of listing images. Higher count typically leads to better conversions.",
    name_length: "Product name title character count.",
    description_length: "Total character count in the product description copy."
  };

  // Category style generator for images/placeholders
  const getCategoryStyles = (categoryName) => {
    const cat = categoryName ? categoryName.toLowerCase() : '';
    if (cat.includes("auto")) {
      return { grad: "from-blue-600 to-cyan-500", emoji: "🚗", name: "Automotive" };
    } else if (cat.includes("baby") || cat.includes("bebes")) {
      return { grad: "from-pink-500 to-rose-400", emoji: "🍼", name: "Baby Products" };
    } else if (cat.includes("beauty") || cat.includes("health") || cat.includes("beleza")) {
      return { grad: "from-purple-600 to-pink-500", emoji: "💄", name: "Beauty & Health" };
    } else if (cat.includes("toy") || cat.includes("brinquedos")) {
      return { grad: "from-amber-500 to-yellow-400", emoji: "🧸", name: "Toys" };
    } else if (cat.includes("computer") || cat.includes("informatica") || cat.includes("accessories")) {
      return { grad: "from-indigo-600 to-blue-500", emoji: "💻", name: "Computers & Tech" };
    } else if (cat.includes("phone") || cat.includes("telefonia")) {
      return { grad: "from-cyan-600 to-teal-500", emoji: "📱", name: "Mobile Phones" };
    } else if (cat.includes("furniture") || cat.includes("decor") || cat.includes("moveis")) {
      return { grad: "from-amber-700 to-yellow-600", emoji: "🛋️", name: "Furniture" };
    } else if (cat.includes("pet")) {
      return { grad: "from-orange-500 to-yellow-500", emoji: "🐶", name: "Pet Supplies" };
    } else if (cat.includes("book") || cat.includes("livros")) {
      return { grad: "from-emerald-600 to-teal-500", emoji: "📚", name: "Books" };
    } else if (cat.includes("bedding") || cat.includes("cama")) {
      return { grad: "from-sky-500 to-indigo-500", emoji: "🛌", name: "Home & Bedding" };
    } else if (cat.includes("fashion") || cat.includes("accessories") || cat.includes("bolsas")) {
      return { grad: "from-rose-500 to-pink-500", emoji: "👜", name: "Fashion & Bags" };
    } else if (cat.includes("audio")) {
      return { grad: "from-violet-600 to-purple-500", emoji: "🎧", name: "Audio Devices" };
    } else if (cat.includes("food") || cat.includes("alimentos") || cat.includes("grocer")) {
      return { grad: "from-green-600 to-emerald-500", emoji: "🍏", name: "Food & Grocery" };
    } else if (cat.includes("sport") || cat.includes("lazer")) {
      return { grad: "from-emerald-500 to-green-600", emoji: "⚽", name: "Sports & Outdoors" };
    } else if (cat.includes("watch") || cat.includes("relogios")) {
      return { grad: "from-yellow-600 to-amber-500", emoji: "⌚", name: "Watches" };
    } else {
      return { grad: "from-purple-900 to-indigo-950", emoji: "📦", name: "General Goods" };
    }
  };

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Sync category selection & fetch all category products immediately
  useEffect(() => {
    if (categories && categories.length > 0) {
      // Find the first category or keep existing if matching
      const currentEnglish = formData.category || categories[0].english;
      const matched = categories.find(c => c.english === currentEnglish) || categories[0];
      
      setSelectedCategoryObj(matched);
      setFormData(prev => ({ ...prev, category: matched.english }));
      fetchCategoryProducts(matched.english);
    }
  }, [categories]);

  // Load all products of selected category for instant, client-side autocomplete matching
  const fetchCategoryProducts = async (categoryEnglish) => {
    setLoadingProducts(true);
    setSearchResults([]);
    setSearchQuery('');
    setSelectedProduct(null);
    setResult(null);
    try {
      const res = await fetch(getApiUrl(`/api/products/search?category=${encodeURIComponent(categoryEnglish)}`));
      if (res.ok) {
        const data = await res.json();
        setCategoryProducts(data);
      }
    } catch (err) {
      console.error("Error pre-loading category products:", err);
    } finally {
      setLoadingProducts(false);
    }
  };

  // Instant client-side search autocomplete
  useEffect(() => {
    if (!searchQuery.trim() || searchQuery === (selectedProduct ? selectedProduct.product_name : '')) {
      setSearchResults([]);
      return;
    }

    const cleanQuery = searchQuery.trim().toLowerCase();
    const matches = categoryProducts.filter(p => 
      p.product_name.toLowerCase().includes(cleanQuery) || 
      p.product_id.toLowerCase().includes(cleanQuery)
    ).slice(0, 15);

    setSearchResults(matches);
    setShowDropdown(true);
  }, [searchQuery, categoryProducts, selectedProduct]);

  // Handle category dropdown change
  const handleCategoryChange = (e) => {
    const val = e.target.value;
    const matched = categories.find(c => c.english === val);
    if (matched) {
      setSelectedCategoryObj(matched);
      setFormData(prev => ({ 
        ...prev, 
        category: matched.english,
        weight: '500',
        length: '20',
        height: '10',
        width: '15',
        photos: '3',
        freight: '15.50',
        name_length: '40',
        description_length: '250'
      }));
      fetchCategoryProducts(matched.english);
    }
  };

  // Select item from suggestions list
  const handleSelectProduct = (product) => {
    setSelectedProduct(product);
    setSearchQuery(product.product_name);
    setShowDropdown(false);
    setResult(null);
    
    // Auto-fill all sliders using historical values
    setFormData({
      category: product.category_english,
      weight: String(Math.round(product.weight)),
      length: String(Math.round(product.length)),
      height: String(Math.round(product.height)),
      width: String(Math.round(product.width)),
      photos: String(product.photos),
      freight: product.avg_freight.toFixed(2),
      name_length: String(product.name_length),
      description_length: String(product.description_length)
    });
    
    if (showToast) {
      showToast('success', `Loaded historical specs for "${product.product_name}"`);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handlePredict = async (e) => {
    if (e) e.preventDefault();
    
    const weightVal = parseFloat(formData.weight);
    const lengthVal = parseFloat(formData.length);
    const heightVal = parseFloat(formData.height);
    const widthVal = parseFloat(formData.width);
    const freightVal = parseFloat(formData.freight);
    const photosVal = parseInt(formData.photos);
    const nameLenVal = parseInt(formData.name_length);
    const descLenVal = parseInt(formData.description_length);

    if (
      !formData.category ||
      isNaN(weightVal) || weightVal <= 0 ||
      isNaN(lengthVal) || lengthVal <= 0 ||
      isNaN(heightVal) || heightVal <= 0 ||
      isNaN(widthVal) || widthVal <= 0 ||
      isNaN(freightVal) || freightVal < 0 ||
      isNaN(nameLenVal) || nameLenVal <= 0 ||
      isNaN(descLenVal) || descLenVal <= 0
    ) {
      setError("Please check feature inputs. Slider parameters must contain valid numeric constraints.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    const finalMode = comparePrediction ? 'compare' : predictionMode;

    try {
      const response = await fetch(getApiUrl('/api/predict'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: formData.category,
          weight: weightVal,
          length: lengthVal,
          height: heightVal,
          width: widthVal,
          photos: photosVal,
          freight: freightVal,
          name_length: nameLenVal,
          description_length: descLenVal,
          mode: finalMode,
          selected_model: selectedModel,
          product_id: selectedProduct ? selectedProduct.product_id : null,
          product_name: selectedProduct ? selectedProduct.product_name : null
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Prediction request failed.");
      }

      const data = await response.json();
      setResult(data);
      if (showToast) {
        showToast('success', `Optimized retail price generated successfully!`);
      }
    } catch (err) {
      setError(err.message || "Failed to calculate forecasts. Ensure the models are trained.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = (format) => {
    const queryParams = new URLSearchParams({
      category: formData.category,
      weight: formData.weight,
      length: formData.length,
      height: formData.height,
      width: formData.width,
      photos: formData.photos,
      freight: formData.freight,
      name_length: formData.name_length,
      description_length: formData.description_length,
      mode: comparePrediction ? 'compare' : predictionMode,
      selected_model: selectedModel,
      format: format
    });
    if (selectedProduct) {
      queryParams.append("product_id", selectedProduct.product_id);
      queryParams.append("product_name", selectedProduct.product_name);
    }
    window.open(getApiUrl(`/api/download?${queryParams.toString()}`), '_blank');
  };

  const activeCategoryStyle = getCategoryStyles(formData.category);

  return (
    <div className="space-y-8 animate-fadeIn max-w-7xl mx-auto pb-12">
      {/* Top Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-white/5 pb-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-purple-100 to-purple-400">
            AI Product Pricing Simulator
          </h1>
          <p className="text-gray-400 mt-1.5 text-sm">
            Configure logistics attributes, load real Olist product history, and forecast optimal selling price index.
          </p>
        </div>

        {/* Prediction Mode Selector */}
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-500 font-bold uppercase tracking-wider hidden sm:inline">Prediction Mode:</span>
          <div className="flex bg-white/5 border border-white/10 p-1 rounded-xl shrink-0 backdrop-blur-md">
            {[
              { id: 'best', label: 'Champion Model' },
              { id: 'single', label: 'Select Specific Model' }
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  setPredictionMode(mode.id);
                  setResult(null);
                }}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all duration-300 ${
                  predictionMode === mode.id
                    ? 'bg-purple-600 text-white shadow-[0_0_15px_rgba(168,85,247,0.5)]'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Container Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Interactive Wizard Controls (5 columns) */}
        <div className="lg:col-span-5 space-y-6">
          <form onSubmit={handlePredict} className="bg-[#0b0717]/80 backdrop-blur-md border border-white/5 p-6 rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.5)] space-y-6">
            <div className="flex items-center gap-2 border-b border-white/5 pb-3">
              <Sliders className="w-4 h-4 text-purple-400" />
              <h3 className="text-sm font-black text-white uppercase tracking-wider">
                Simulation Setup Workflow
              </h3>
            </div>

            {/* Step 1: English Category Selection */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-[10px] font-bold text-purple-400 uppercase tracking-widest flex items-center gap-1">
                  Step 1. English Category
                </label>
                <div className="group relative z-30">
                  <HelpIcon className="w-3.5 h-3.5 text-gray-500 cursor-help" />
                  <span className="absolute bottom-full right-0 mb-2 hidden group-hover:block w-56 p-2.5 bg-[#110c24]/95 border border-white/10 text-[10px] text-gray-300 rounded-lg shadow-2xl backdrop-blur-md leading-normal">
                    {tooltips.category}
                  </span>
                </div>
              </div>
              
              <select
                name="category"
                value={formData.category}
                onChange={handleCategoryChange}
                className="w-full px-4 py-3 bg-black/60 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all font-semibold"
              >
                {categories.map((cat, idx) => (
                  <option key={idx} value={cat.english} className="bg-[#0f0a1c] text-white">
                    {cat.english}
                  </option>
                ))}
              </select>
            </div>

            {/* Step 2: Intelligent Autocomplete Product Search */}
            <div className="space-y-2 relative" ref={dropdownRef}>
              <label className="text-[10px] font-bold text-purple-400 uppercase tracking-widest block">
                Step 2. Product Auto-Fill Search
              </label>
              
              <div className="relative">
                <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-500" />
                <input
                  type="text"
                  placeholder={loadingProducts ? "Caching products list..." : "Search product (e.g. 'blu', 'lap', 'case')..."}
                  value={searchQuery}
                  disabled={loadingProducts}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowDropdown(true);
                  }}
                  className="w-full pl-11 pr-10 py-3 bg-black/60 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all placeholder:text-gray-600"
                />
                {loadingProducts && (
                  <div className="absolute right-3.5 top-3.5 w-4 h-4 border-2 border-purple-500/20 border-t-purple-500 rounded-full animate-spin" />
                )}
              </div>

              {/* Instant Suggestions Dropdown */}
              {showDropdown && searchResults.length > 0 && (
                <div className="absolute left-0 right-0 mt-2 bg-[#120c27]/95 border border-white/10 rounded-xl max-h-64 overflow-y-auto shadow-[0_10px_40px_rgba(0,0,0,0.8)] z-50 divide-y divide-white/5 backdrop-blur-md">
                  {searchResults.map((p, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectProduct(p)}
                      className="w-full text-left px-4 py-3 hover:bg-purple-950/40 transition-colors flex flex-col gap-1 text-xs"
                    >
                      <span className="font-bold text-white">{p.product_name}</span>
                      <div className="flex justify-between items-center text-[10px] text-gray-500">
                        <span>Rating: ⭐{p.average_customer_rating} ({p.total_orders} sales)</span>
                        <span className="font-mono">Avg Price: ₹{p.historical_average_price.toFixed(2)}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Model Settings Block */}
            <div className="space-y-4 pt-2 border-t border-white/5">
              
              {/* Dropdown specific model */}
              {predictionMode === 'single' && (
                <div className="space-y-2 animate-slideDown">
                  <label className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest block">
                    Choose Regressor Algorithm
                  </label>
                  <select
                    name="selected_model"
                    value={selectedModel}
                    onChange={(e) => {
                      setSelectedModel(e.target.value);
                      setResult(null);
                    }}
                    className="w-full px-4 py-3 bg-purple-950/20 border border-purple-500/30 rounded-xl text-white text-sm focus:outline-none focus:border-purple-500 transition-all font-semibold"
                  >
                    {modelsList.map((m, idx) => (
                      <option key={idx} value={m} className="bg-[#0f0a1c] text-white">
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Compare Checkbox */}
              <div className="flex items-center gap-3 p-3 bg-white/5 border border-white/5 rounded-xl hover:bg-white/10 transition-colors cursor-pointer">
                <input
                  type="checkbox"
                  id="compare_prediction"
                  checked={comparePrediction}
                  onChange={(e) => {
                    setComparePrediction(e.target.checked);
                    setResult(null);
                  }}
                  className="w-4 h-4 rounded accent-purple-500 cursor-pointer"
                />
                <label htmlFor="compare_prediction" className="text-xs font-bold text-gray-300 cursor-pointer select-none">
                  Compare predictions across all 8 models
                </label>
              </div>
            </div>

            {/* Slider Parameters (Step 3: Modify Attributes) */}
            <div className="space-y-4 pt-4 border-t border-white/5">
              <span className="text-[10px] font-bold text-purple-400 uppercase tracking-widest block">
                Step 3. Customize Simulated Attributes
              </span>

              {/* Weight Slider */}
              <div className="space-y-2 group/slider relative">
                <div className="flex justify-between text-xs font-bold text-gray-400">
                  <span className="flex items-center gap-1 cursor-help hover:text-white transition-colors">
                    Product Weight (g)
                    <Info className="w-3.5 h-3.5 text-gray-500" />
                  </span>
                  <span className="text-purple-400 font-mono text-xs">{formData.weight} g</span>
                </div>
                {/* Tooltip description */}
                <div className="absolute left-0 bottom-full mb-1.5 hidden group-hover/slider:block w-full p-2 bg-[#120c27] border border-white/10 text-[10px] text-gray-300 rounded-lg shadow-2xl z-30 leading-normal">
                  {tooltips.weight}
                </div>
                <input
                  type="range"
                  name="weight"
                  min="10"
                  max="10000"
                  step="10"
                  value={formData.weight}
                  onChange={handleChange}
                  className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-purple-500"
                />
              </div>

              {/* Freight Slider */}
              <div className="space-y-2 group/slider relative">
                <div className="flex justify-between text-xs font-bold text-gray-400">
                  <span className="flex items-center gap-1 cursor-help hover:text-white transition-colors">
                    Freight Cost (INR)
                    <Info className="w-3.5 h-3.5 text-gray-500" />
                  </span>
                  <span className="text-purple-400 font-mono text-xs">₹{parseFloat(formData.freight).toFixed(2)}</span>
                </div>
                <div className="absolute left-0 bottom-full mb-1.5 hidden group-hover/slider:block w-full p-2 bg-[#120c27] border border-white/10 text-[10px] text-gray-300 rounded-lg shadow-2xl z-30 leading-normal">
                  {tooltips.freight}
                </div>
                <input
                  type="range"
                  name="freight"
                  min="1"
                  max="150"
                  step="0.5"
                  value={formData.freight}
                  onChange={handleChange}
                  className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-purple-500"
                />
              </div>

              {/* Dimensions Section */}
              <div className="bg-white/5 border border-white/5 p-4 rounded-xl space-y-4">
                <span className="text-[9px] font-bold text-gray-500 uppercase tracking-widest block">Volumetric Size Dimensions</span>
                
                {/* Length */}
                <div className="space-y-2 group/slider relative">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400 flex items-center gap-1 cursor-help">
                      Length
                      <Info className="w-3 h-3 text-gray-500" />
                    </span>
                    <span className="text-cyan-400 font-bold font-mono text-xs">{formData.length} cm</span>
                  </div>
                  <div className="absolute left-0 bottom-full mb-1.5 hidden group-hover/slider:block w-full p-2 bg-[#120c27] border border-white/10 text-[10px] text-gray-300 rounded-lg shadow-2xl z-30 leading-normal">
                    {tooltips.length}
                  </div>
                  <input
                    type="range"
                    name="length"
                    min="5"
                    max="100"
                    value={formData.length}
                    onChange={handleChange}
                    className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                  />
                </div>

                {/* Height */}
                <div className="space-y-2 group/slider relative">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400 flex items-center gap-1 cursor-help">
                      Height
                      <Info className="w-3 h-3 text-gray-500" />
                    </span>
                    <span className="text-cyan-400 font-bold font-mono text-xs">{formData.height} cm</span>
                  </div>
                  <div className="absolute left-0 bottom-full mb-1.5 hidden group-hover/slider:block w-full p-2 bg-[#120c27] border border-white/10 text-[10px] text-gray-300 rounded-lg shadow-2xl z-30 leading-normal">
                    {tooltips.height}
                  </div>
                  <input
                    type="range"
                    name="height"
                    min="5"
                    max="100"
                    value={formData.height}
                    onChange={handleChange}
                    className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                  />
                </div>

                {/* Width */}
                <div className="space-y-2 group/slider relative">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400 flex items-center gap-1 cursor-help">
                      Width
                      <Info className="w-3 h-3 text-gray-500" />
                    </span>
                    <span className="text-cyan-400 font-bold font-mono text-xs">{formData.width} cm</span>
                  </div>
                  <div className="absolute left-0 bottom-full mb-1.5 hidden group-hover/slider:block w-full p-2 bg-[#120c27] border border-white/10 text-[10px] text-gray-300 rounded-lg shadow-2xl z-30 leading-normal">
                    {tooltips.width}
                  </div>
                  <input
                    type="range"
                    name="width"
                    min="5"
                    max="100"
                    value={formData.width}
                    onChange={handleChange}
                    className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                  />
                </div>
              </div>

              {/* Photos & Text Length Attributes */}
              <div className="space-y-4">
                {/* Photos */}
                <div className="space-y-2 group/slider relative">
                  <div className="flex justify-between text-xs font-bold text-gray-400">
                    <span className="flex items-center gap-1 cursor-help">
                      Storefront Photos
                      <Info className="w-3.5 h-3.5 text-gray-500" />
                    </span>
                    <span className="text-purple-400 font-mono text-xs">{formData.photos} images</span>
                  </div>
                  <div className="absolute left-0 bottom-full mb-1.5 hidden group-hover/slider:block w-full p-2 bg-[#120c27] border border-white/10 text-[10px] text-gray-300 rounded-lg shadow-2xl z-30 leading-normal">
                    {tooltips.photos}
                  </div>
                  <input
                    type="range"
                    name="photos"
                    min="1"
                    max="12"
                    value={formData.photos}
                    onChange={handleChange}
                    className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-purple-500"
                  />
                </div>

                {/* Name Length */}
                <div className="space-y-2 group/slider relative">
                  <div className="flex justify-between text-xs font-bold text-gray-400">
                    <span className="flex items-center gap-1 cursor-help">
                      Name Character Count
                      <Info className="w-3.5 h-3.5 text-gray-500" />
                    </span>
                    <span className="text-purple-400 font-mono text-xs">{formData.name_length} chars</span>
                  </div>
                  <div className="absolute left-0 bottom-full mb-1.5 hidden group-hover/slider:block w-full p-2 bg-[#120c27] border border-white/10 text-[10px] text-gray-300 rounded-lg shadow-2xl z-30 leading-normal">
                    {tooltips.name_length}
                  </div>
                  <input
                    type="range"
                    name="name_length"
                    min="5"
                    max="100"
                    value={formData.name_length}
                    onChange={handleChange}
                    className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-purple-500"
                  />
                </div>

                {/* Description Length */}
                <div className="space-y-2 group/slider relative">
                  <div className="flex justify-between text-xs font-bold text-gray-400">
                    <span className="flex items-center gap-1 cursor-help">
                      Description Word Count
                      <Info className="w-3.5 h-3.5 text-gray-500" />
                    </span>
                    <span className="text-purple-400 font-mono text-xs">{formData.description_length} chars</span>
                  </div>
                  <div className="absolute left-0 bottom-full mb-1.5 hidden group-hover/slider:block w-full p-2 bg-[#120c27] border border-white/10 text-[10px] text-gray-300 rounded-lg shadow-2xl z-30 leading-normal">
                    {tooltips.description_length}
                  </div>
                  <input
                    type="range"
                    name="description_length"
                    min="10"
                    max="1500"
                    step="10"
                    value={formData.description_length}
                    onChange={handleChange}
                    className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-purple-500"
                  />
                </div>
              </div>
            </div>

            {/* Step 4: Run Price Optimizer Predict Button */}
            <button
              type="submit"
              disabled={loading || loadingProducts}
              className="w-full flex items-center justify-center gap-2 px-6 py-4 rounded-xl bg-gradient-to-r from-cyan-500 via-purple-600 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-black text-sm tracking-wide uppercase transition-all shadow-[0_0_20px_rgba(168,85,247,0.4)] disabled:opacity-50"
            >
              <Calculator className="w-4 h-4 animate-pulse" />
              {loading ? 'Optimizing Target Price...' : 'Predict Recommended Price'}
            </button>
          </form>
        </div>

        {/* Right Output Panels (7 columns) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Selected Product Summary Card */}
          {selectedProduct ? (
            <div className="bg-[#110a26]/70 border border-purple-500/20 p-5 rounded-2xl shadow-[0_0_30px_rgba(147,51,234,0.1)] flex flex-col md:flex-row gap-5 items-stretch relative overflow-hidden animate-fadeIn">
              <div className="absolute top-0 right-0 px-3 py-1 bg-purple-500/10 rounded-bl-xl text-[8px] font-black uppercase tracking-widest text-purple-300 border-l border-b border-purple-500/20">
                Historic Catalog Entry
              </div>
              
              {/* Product Cover/Gradient Placeholder Image */}
              <div className={`w-full md:w-32 shrink-0 flex flex-col items-center justify-center bg-gradient-to-br ${activeCategoryStyle.grad} border border-white/10 rounded-xl min-h-[120px] text-center shadow-lg relative overflow-hidden`}>
                <div className="absolute inset-0 bg-black/10 backdrop-blur-[1px]" />
                <span className="text-5xl select-none z-10 animate-bounce">{activeCategoryStyle.emoji}</span>
                <span className="text-[9px] text-white/80 font-black uppercase tracking-widest mt-2 z-10 px-1 truncate max-w-full">
                  {activeCategoryStyle.name}
                </span>
              </div>
              
              {/* Product details */}
              <div className="flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <h4 className="text-md font-black text-white leading-tight pr-12">{selectedProduct.product_name}</h4>
                  <p className="text-[10px] text-purple-400 font-bold mt-1">
                    {selectedProduct.category_english} | <span className="font-mono text-gray-500">ID: {selectedProduct.product_id}</span>
                  </p>
                </div>
                
                {/* Real values summary stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[10px]">
                  <div className="bg-white/5 p-2.5 rounded-xl border border-white/5">
                    <span className="text-gray-500 block uppercase text-[8px]">Hist. Average</span>
                    <strong className="text-white font-mono text-xs">₹{selectedProduct.historical_average_price.toFixed(2)}</strong>
                  </div>
                  <div className="bg-white/5 p-2.5 rounded-xl border border-white/5">
                    <span className="text-gray-500 block uppercase text-[8px]">Min / Max</span>
                    <strong className="text-white font-mono text-[10px]">₹{selectedProduct.historical_min_price.toFixed(0)} - ₹{selectedProduct.historical_max_price.toFixed(0)}</strong>
                  </div>
                  <div className="bg-white/5 p-2.5 rounded-xl border border-white/5">
                    <span className="text-gray-500 block uppercase text-[8px]">Avg Delivery</span>
                    <strong className="text-white font-mono text-xs">{selectedProduct.avg_delivery_days.toFixed(1)} d</strong>
                  </div>
                  <div className="bg-white/5 p-2.5 rounded-xl border border-white/5">
                    <span className="text-gray-500 block uppercase text-[8px]">Total Sales</span>
                    <strong className="text-white font-mono text-xs">{selectedProduct.total_orders} items</strong>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-white/5">
                  {/* Rating Stars representation */}
                  <div className="flex items-center gap-1.5">
                    <div className="flex items-center text-yellow-400">
                      {[...Array(5)].map((_, i) => (
                        <Star 
                          key={i} 
                          className={`w-3.5 h-3.5 ${
                            i < Math.round(selectedProduct.average_customer_rating) 
                              ? 'fill-yellow-400 text-yellow-400' 
                              : 'text-gray-700'
                          }`} 
                        />
                      ))}
                    </div>
                    <span className="text-[10px] font-extrabold text-white">{selectedProduct.average_customer_rating} / 5.0</span>
                  </div>
                  
                  {/* Popularity bar */}
                  <div className="flex items-center gap-2 flex-1 max-w-xs">
                    <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider">Popularity:</span>
                    <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-purple-500 to-indigo-500" style={{ width: `${selectedProduct.popularity_score}%` }} />
                    </div>
                    <span className="text-[10px] text-purple-400 font-bold font-mono">{selectedProduct.popularity_score}%</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Selected category generic card placeholder when no specific item loaded */
            <div className="bg-[#110a26]/30 border border-white/5 p-5 rounded-2xl flex items-center gap-4 animate-fadeIn">
              <div className={`w-12 h-12 flex items-center justify-center bg-gradient-to-br ${activeCategoryStyle.grad} border border-white/10 rounded-xl`}>
                <span className="text-2xl">{activeCategoryStyle.emoji}</span>
              </div>
              <div>
                <h4 className="text-xs font-black text-white uppercase tracking-wider">Simulating Generic Item</h4>
                <p className="text-[10px] text-gray-400">No specific catalog product loaded. Custom pricing simulation weights apply.</p>
              </div>
            </div>
          )}

          {/* Loader Skeleton */}
          {loading && (
            <div className="bg-[#0b0717]/50 border border-white/5 p-8 rounded-2xl flex flex-col items-center justify-center text-center space-y-4 min-h-[420px]">
              <div className="w-12 h-12 rounded-full border-4 border-purple-500/20 border-t-purple-500 animate-spin" />
              <p className="text-purple-300 text-sm font-bold animate-pulse">Running advanced pricing regression simulations...</p>
            </div>
          )}

          {/* Empty Awaiting Input State */}
          {!result && !error && !loading && (
            <div className="bg-[#0b0717]/30 border border-dashed border-white/10 p-8 rounded-2xl flex flex-col items-center justify-center text-center space-y-5 min-h-[420px]">
              <div className="p-4 rounded-full bg-purple-500/5 text-purple-400 border border-purple-500/10">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <h3 className="text-white font-bold text-sm uppercase tracking-wider">Awaiting Simulation Constraints</h3>
              <p className="text-gray-400 text-xs max-w-sm leading-relaxed">
                Select an English category, search for a product (or adjust parameters manually), and click "Predict Price" to launch the prediction models.
              </p>
            </div>
          )}

          {/* Error Message Panel */}
          {error && (
            <div className="bg-rose-950/10 border border-rose-500/30 p-8 rounded-2xl flex flex-col items-center justify-center text-center space-y-4 min-h-[420px]">
              <div className="p-3.5 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30 font-black">!</div>
              <h3 className="text-white font-black text-sm uppercase tracking-wider">Prediction Refused</h3>
              <p className="text-rose-300 text-xs max-w-xs">{error}</p>
            </div>
          )}

          {/* Prediction Results Display */}
          {result && !loading && (
            <div className="bg-[#0b0717]/80 backdrop-blur-md border border-white/5 p-6 rounded-2xl flex flex-col justify-between min-h-[420px] relative overflow-hidden animate-fadeIn space-y-6">
              {/* Highlight strip top */}
              <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-purple-500 via-cyan-400 to-indigo-600 shadow-[0_0_15px_rgba(34,211,238,0.5)]" />
              
              <div className="flex justify-between items-center border-b border-white/5 pb-4">
                <span className="px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-300 text-[10px] font-black uppercase tracking-wider border border-cyan-500/25">
                  Simulation Outcome
                </span>
                
                {/* Download PDF/CSV Buttons */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDownload('pdf')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/25 text-[10px] font-bold text-purple-300 transition-colors"
                  >
                    <FileDown className="w-3.5 h-3.5" /> PDF Report
                  </button>
                  <button
                    onClick={() => handleDownload('csv')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/25 text-[10px] font-bold text-cyan-300 transition-colors"
                  >
                    <FileDown className="w-3.5 h-3.5" /> CSV Data
                  </button>
                </div>
              </div>

              {/* Recommended Selling Price Card */}
              <div className="text-center space-y-3 bg-white/5 border border-white/5 p-6 rounded-2xl relative overflow-hidden shadow-inner">
                <p className="text-[10px] text-gray-500 uppercase tracking-widest font-black">
                  Recommended Selling Price
                </p>
                <h2 className="text-5xl font-black tracking-wider text-white text-glow">
                  ₹{result.recommended_price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </h2>
                
                <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto pt-4 border-t border-white/5 mt-4">
                  <div className="text-center">
                    <span className="text-[9px] text-gray-500 uppercase block font-bold">Dataset Average</span>
                    <strong className="text-sm text-gray-300 font-mono">₹{result.dataset_average?.toFixed(2)}</strong>
                  </div>
                  <div className="text-center border-l border-white/5">
                    <span className="text-[9px] text-gray-500 uppercase block font-bold">Difference</span>
                    <strong className={`text-sm font-mono font-bold ${result.difference_value >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {result.difference_value >= 0 ? '+' : ''}₹{result.difference_value?.toFixed(2)}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Prediction Metadata KPI Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white/5 p-3 rounded-xl border border-white/5 flex flex-col items-center text-center justify-center">
                  <span className="text-[8px] text-gray-500 uppercase font-black tracking-wider mb-1">Selected Model</span>
                  <span className="text-[10px] text-purple-300 font-bold truncate max-w-full flex items-center gap-1">
                    <Cpu className="w-3 h-3 text-purple-400 shrink-0" />
                    {result.champion_model.replace(" Regressor", "")}
                  </span>
                </div>
                
                <div className="bg-white/5 p-3 rounded-xl border border-white/5 flex flex-col items-center text-center justify-center">
                  <span className="text-[8px] text-gray-500 uppercase font-black tracking-wider mb-1">Confidence</span>
                  <span className="text-[10px] text-emerald-300 font-bold flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
                    {result.confidence}%
                  </span>
                </div>
                
                <div className="bg-white/5 p-3 rounded-xl border border-white/5 flex flex-col items-center text-center justify-center">
                  <span className="text-[8px] text-gray-500 uppercase font-black tracking-wider mb-1">Latency</span>
                  <span className="text-[10px] text-cyan-300 font-bold font-mono flex items-center gap-1">
                    <Clock className="w-3 h-3 text-cyan-400 shrink-0" />
                    {result.inference_time_ms.toFixed(1)} ms
                  </span>
                </div>
                
                <div className="bg-white/5 p-3 rounded-xl border border-white/5 flex flex-col items-center text-center justify-center">
                  <span className="text-[8px] text-gray-500 uppercase font-black tracking-wider mb-1">Inference Quality</span>
                  <span className="text-[10px] text-blue-300 font-bold flex items-center gap-1">
                    <BadgePercent className="w-3 h-3 text-blue-400 shrink-0" />
                    {result.quality_status}
                  </span>
                </div>
              </div>

              {/* Historical Comparison Matrix Cards */}
              <div className="space-y-3">
                <h4 className="text-[9px] font-bold text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
                  <ArrowRightLeft className="w-3.5 h-3.5 text-purple-400" />
                  Historical Comparison Matrix
                </h4>
                
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 text-center">
                  <div className="bg-white/5 p-3 rounded-xl border border-white/5 hover:bg-white/10 transition-colors">
                    <span className="text-gray-500 block text-[8px] uppercase font-bold mb-1">Hist. Mean</span>
                    <strong className="text-white font-mono text-xs">₹{selectedProduct ? selectedProduct.historical_average_price.toFixed(0) : result.dataset_average.toFixed(0)}</strong>
                  </div>
                  <div className="bg-white/5 p-3 rounded-xl border border-white/5 hover:bg-white/10 transition-colors">
                    <span className="text-gray-500 block text-[8px] uppercase font-bold mb-1">Hist. Min</span>
                    <strong className="text-white font-mono text-xs">₹{selectedProduct ? selectedProduct.historical_min_price.toFixed(0) : (result.dataset_average*0.5).toFixed(0)}</strong>
                  </div>
                  <div className="bg-white/5 p-3 rounded-xl border border-white/5 hover:bg-white/10 transition-colors">
                    <span className="text-gray-500 block text-[8px] uppercase font-bold mb-1">Hist. Max</span>
                    <strong className="text-white font-mono text-xs">₹{selectedProduct ? selectedProduct.historical_max_price.toFixed(0) : (result.dataset_average*2).toFixed(0)}</strong>
                  </div>
                  <div className="bg-white/5 p-3 rounded-xl border border-white/5 hover:bg-white/10 transition-colors">
                    <span className="text-gray-500 block text-[8px] uppercase font-bold mb-1">Median</span>
                    <strong className="text-white font-mono text-xs">₹{selectedProduct ? selectedProduct.median_price.toFixed(0) : result.dataset_average.toFixed(0)}</strong>
                  </div>
                  <div className="bg-purple-950/40 p-3 rounded-xl border border-purple-500/20 shadow-inner">
                    <span className="text-purple-400 block text-[8px] uppercase font-black mb-1">Predicted</span>
                    <strong className="text-purple-300 font-mono text-xs font-black">₹{result.recommended_price.toFixed(0)}</strong>
                  </div>
                  <div className="bg-white/5 p-3 rounded-xl border border-white/5 hover:bg-white/10 transition-colors">
                    <span className="text-gray-500 block text-[8px] uppercase font-bold mb-1">Difference</span>
                    <strong className={`font-mono text-xs font-bold ${result.difference_value >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {result.difference_value >= 0 ? '+' : ''}₹{result.difference_value.toFixed(0)}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Models Comparison Matrix (Table visible if checkbox toggled) */}
              {comparePrediction && result.comparison_table && (
                <div className="space-y-3 border border-white/5 rounded-xl bg-black/40 p-4 animate-fadeIn">
                  <h4 className="text-[10px] font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-yellow-400" />
                    Multi-Model Comparison Predictions
                  </h4>
                  
                  <div className="max-h-[160px] overflow-y-auto pr-1">
                    <table className="w-full text-left text-xs text-gray-300">
                      <thead className="text-[9px] text-gray-400 uppercase bg-white/5 tracking-wider sticky top-0">
                        <tr>
                          <th className="py-2 px-3">Regression Model</th>
                          <th className="py-2 px-3 text-right">Predicted Price</th>
                          <th className="py-2 px-3 text-center">R² Score</th>
                          <th className="py-2 px-3 text-center">RMSE</th>
                          <th className="py-2 px-3 text-right">Latency</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {result.comparison_table.map((row, idx) => {
                          const isChamp = row.model_name === result.champion_model;
                          return (
                            <tr key={idx} className={isChamp ? "bg-purple-500/10 text-white font-semibold border-y border-purple-500/20" : "hover:bg-white/5"}>
                              <td className="py-2 px-3 flex items-center gap-1.5">
                                {isChamp && <Trophy className="w-3.5 h-3.5 text-yellow-400 shrink-0" />}
                                {row.model_name.replace(" Regressor", "")}
                                {isChamp && <span className="text-[8px] bg-yellow-400/20 text-yellow-400 px-1 py-0.2 rounded font-black uppercase tracking-widest shrink-0">Champ</span>}
                              </td>
                              <td className="py-2 px-3 text-right font-mono font-bold">₹{row.predicted_price.toFixed(2)}</td>
                              <td className="py-2 px-3 text-center font-mono">{row.r2_score.toFixed(4)}</td>
                              <td className="py-2 px-3 text-center font-mono">{row.rmse.toFixed(2)}</td>
                              <td className="py-2 px-3 text-right font-mono text-cyan-400">{row.prediction_time_ms} ms</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Explanations section */}
              {result.explanations && result.explanations.length > 0 && (
                <div className="p-4 bg-white/5 border border-white/5 rounded-xl text-left text-xs text-gray-400 space-y-2.5">
                  <span className="font-bold text-white uppercase tracking-wider text-[9px] flex items-center gap-1.5">
                    <ListCollapse className="w-3.5 h-3.5 text-purple-400" />
                    Prediction Explanation (Feature Weights)
                  </span>
                  <ul className="list-disc pl-4 space-y-2 text-gray-300 leading-relaxed text-[11px]">
                    {result.explanations.map((exp, idx) => (
                      <li key={idx}>{exp}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Predictor;

import React, { useState, useEffect } from 'react';
import { 
  MessageSquare, 
  ThumbsUp, 
  Send, 
  PlusCircle, 
  Search, 
  Filter, 
  User, 
  Clock, 
  Tag, 
  Award,
  AlertCircle,
  TrendingUp,
  Bookmark
} from 'lucide-react';

interface ForumComment {
  id: string;
  author: string;
  authorBadge: string;
  avatarColor: string;
  content: string;
  timestamp: string;
  likes: number;
}

interface ForumThread {
  id: string;
  title: string;
  author: string;
  authorBadge: string;
  avatarColor: string;
  content: string;
  category: string;
  tags: string[];
  likes: number;
  comments: ForumComment[];
  timestamp: string;
  isLiked?: boolean;
}

const DEFAULT_THREADS: ForumThread[] = [
  {
    id: 't1',
    title: 'چرا حد ضرر (Stop Loss) در معاملات مظنه فردایی حیاتی‌تر از بورس است؟',
    author: 'امیر (تریدر طلایی)',
    authorBadge: 'سطح ۳ - معامله‌گر مجرب',
    avatarColor: 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950',
    content: 'دوستان عزیز صنف، بارها دیده‌ام که تریدرهای تازه‌وارد به امید بازگشت قیمت، پوزیشن‌های تعهدی خرید یا فروش منفی خود را تسویه نمی‌کنند و اصطلاحاً «دیکته برعکس» می‌نویسند. در بازار طلای تهران به دلیل اهرم بالا و سرعت حرکت قیمت (به ویژه در ساعات انتهایی بازار)، عدم رعایت حد ضرر به معنای مستقیم تخلیه بیعانه و اصطلاحاً «کال مارجین» شدن در عرض چند دقیقه است. روش من این است که همیشه به محض ورود، ۳٪ فاصله را به عنوان حد ضرر آهنین در ذهن یا دفتر معاملاتی ثبت می‌کنم. نظر شما چیست؟',
    category: 'روانشناسی و مدیریت ریسک',
    tags: ['حد ضرر', 'بازار فردایی', 'تجربه'],
    likes: 24,
    timestamp: '۳ ساعت پیش',
    comments: [
      {
        id: 'c1_1',
        author: 'حاج مرتضی (پیر بازار)',
        authorBadge: 'سطح ۴ - امیر بازار',
        avatarColor: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
        content: 'احسنت جوان. در بازار قدیم سبزه میدان هم اگر کسی توان نقد کردن سریع زیان را نداشت، اعتبارش ساقط می‌شد. بازار طلا بی‌رحم‌تر از این حرف‌هاست که با التماس و دعا جهت قیمت عوض شود!',
        timestamp: '۲ ساعت پیش',
        likes: 12
      },
      {
        id: 'c1_2',
        author: 'طلاچی جونیور',
        authorBadge: 'سطح ۲ - کارآموز بازار',
        avatarColor: 'bg-purple-500/10 text-purple-400 border border-purple-500/20',
        content: 'من دیروز دقیقاً همین اشتباه رو کردم و کل سرمایه مجازیم رفت هوا. اگر حد ضرر گذاشته بودم فقط با ۱۰ درصد ضرر خارج می‌شدم. مرسی از یادآوری.',
        timestamp: '۱ ساعت پیش',
        likes: 4
      }
    ]
  },
  {
    id: 't2',
    title: 'فرمول سنتی تبدیل گرم طلای ۱۸ عیار به مثقال ۱۷ عیار بدون ماشین حساب',
    author: 'استاد طلاچی',
    authorBadge: 'سطح ۴ - امیر بازار',
    avatarColor: 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white',
    content: 'برای همکاران جوانی که تازه وارد حجره‌ها شده‌اند: همیشه به یاد داشته باشید مظنه تهران معادل قیمت یک مثقال (۴.۶۰۸ گرم) طلای ۱۷ عیار (عیار ۷۰۵) است. اگر یک شمش یا طلا ۱۸ عیار (عیار ۷۵۰) دارید و می‌خواهید معادل مثقالی آن را بدانید، فرمول ساده این است: وزن طلا را در عیار ضرب کرده و بر حاصل‌ضرب ۴.۶۰۸ در ۰.۷۰۵ تقسیم کنید. به صورت ساده‌تر: وزن طلا ضرب در عدد ۰.۲۳۰۷ معادل تقریبی مثقال ۱۷ عیار را به شما می‌دهد. این فرمول جادویی بنکداران قدیم است که سرعت محاسبات را سه‌برابر می‌کند!',
    category: 'محاسبات و فرمول‌های سنتی',
    tags: ['فرمول مثقال', 'عیار ۱۸', 'ری‌گیری'],
    likes: 45,
    timestamp: 'دیروز',
    comments: [
      {
        id: 'c2_1',
        author: 'حسابدار حجره طوس',
        authorBadge: 'سطح ۳ - معامله‌گر مجرب',
        avatarColor: 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
        content: 'فوق‌العاده بود استاد طلاچی! من سال‌هاست از همین ضریب ۰.۲۳۰۷ استفاده می‌کنم و همیشه دقیق درمیاد. واقعا فوت کوزه‌گری سنتی همینه.',
        timestamp: '۱۹ ساعت پیش',
        likes: 8
      }
    ]
  },
  {
    id: 't3',
    title: 'تفاوت حباب واقعی سکه امامی و ربع سکه در زمان هیجان دلار',
    author: 'کف بازار بزرگ',
    authorBadge: 'سطح ۲ - کارآموز بازار',
    avatarColor: 'bg-[#1e222d] text-amber-500 border border-[#2a2e39]',
    content: 'رصد امروز بازار نشان داد حباب ربع سکه به مرز شگفت‌انگیز ۴۲ درصد رسیده است! در حالی که سکه امامی حباب ۲۱ درصدی دارد. این یعنی خریداران ربع سکه عملاً نصف پول خود را بابت حباب فرضی می‌پردازند. به نظر من در پوزیشن‌های خرید، معامله مظنه آبشده به علت حباب نزدیک به صفر (زیر نیم درصد در اکثر مواقع) بسیار امن‌تر و منطقی‌تر از سرمایه‌گذاری روی مسکوکات طلا در شرایط بحرانی است. تجربه‌ای در این خصوص دارید؟',
    category: 'گزارش کف بازار سبزه میدان',
    tags: ['حباب سکه', 'ربع سکه', 'آبشده'],
    likes: 18,
    timestamp: '۲ روز پیش',
    comments: [
      {
        id: 'c3_1',
        author: 'امیر (تریدر طلایی)',
        authorBadge: 'سطح ۳ - معامله‌گر مجرب',
        avatarColor: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
        content: 'کاملاً درسته. آبشده طلای ری‌گیری شده به هیچ عنوان حباب حبابی شکل مسکوکات طلا رو نداره و ارزش ذاتی طلا حفظ میشه. به همین خاطر بنکداران فیزیکی همیشه فقط آبشده معامله می‌کنند.',
        timestamp: '۱ روز پیش',
        likes: 9
      }
    ]
  }
];

export default function CommunityForumComponent() {
  const [threads, setThreads] = useState<ForumThread[]>(() => {
    const saved = localStorage.getItem('goldemy_forum_threads');
    return saved ? JSON.parse(saved) : DEFAULT_THREADS;
  });

  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('همه');
  const [showNewTopicModal, setShowNewTopicModal] = useState(false);

  // New thread form states
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState('روانشناسی و مدیریت ریسک');
  const [newTagsString, setNewTagsString] = useState('');

  // Comment input state
  const [commentText, setCommentText] = useState('');

  // Persist threads on changes
  useEffect(() => {
    localStorage.setItem('goldemy_forum_threads', JSON.stringify(threads));
  }, [threads]);

  // Categories list
  const categories = [
    'همه',
    'روانشناسی و مدیریت ریسک',
    'محاسبات و فرمول‌های سنتی',
    'گزارش کف بازار سبزه میدان',
    'استراتژی‌های تکنیکال طلا'
  ];

  // Filter threads based on search and category
  const filteredThreads = threads.filter(thread => {
    const matchesCategory = selectedCategory === 'همه' || thread.category === selectedCategory;
    const matchesSearch = thread.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          thread.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          thread.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const handleLikeThread = (threadId: string, e: React.MouseEvent) => {
    e.stopPropagation(); // prevent clicking into thread details
    setThreads(prev => prev.map(t => {
      if (t.id === threadId) {
        const isLiked = !t.isLiked;
        return {
          ...t,
          isLiked,
          likes: isLiked ? t.likes + 1 : t.likes - 1
        };
      }
      return t;
    }));
  };

  const handleCreateTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;

    // Get phone number to mock user name
    const userPhone = localStorage.getItem('goldemy_user_phone') || '0912*******';
    const userEmail = localStorage.getItem('goldemy_user_email') || 'user@goldemy.ir';
    const userNick = `کاربر طلاچی (${userPhone.slice(-4)})`;

    const tags = newTagsString
      .split(',')
      .map(t => t.trim())
      .filter(t => t.length > 0);

    const newThread: ForumThread = {
      id: 't_' + Math.random().toString(36).substr(2, 9),
      title: newTitle,
      author: userNick,
      authorBadge: 'سطح ۱ - نوپا (معامله‌گر دمو)',
      avatarColor: 'bg-gradient-to-r from-teal-500 to-emerald-500 text-slate-950',
      content: newContent,
      category: newCategory,
      tags: tags.length > 0 ? tags : ['تجربه شخصی'],
      likes: 1,
      comments: [],
      timestamp: 'چند ثانیه پیش',
      isLiked: true
    };

    setThreads(prev => [newThread, ...prev]);
    
    // Reset form & close
    setNewTitle('');
    setNewContent('');
    setNewTagsString('');
    setShowNewTopicModal(false);
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || !activeThreadId) return;

    const userPhone = localStorage.getItem('goldemy_user_phone') || '0912*******';
    const userNick = `کاربر (${userPhone.slice(-4)})`;

    const newComment: ForumComment = {
      id: 'c_' + Math.random().toString(36).substr(2, 9),
      author: userNick,
      authorBadge: 'سطح ۱ - نوپا',
      avatarColor: 'bg-slate-800 text-gray-300 border border-slate-700',
      content: commentText,
      timestamp: 'همین الان',
      likes: 0
    };

    setThreads(prev => prev.map(t => {
      if (t.id === activeThreadId) {
        return {
          ...t,
          comments: [...t.comments, newComment]
        };
      }
      return t;
    }));

    setCommentText('');
  };

  const activeThread = threads.find(t => t.id === activeThreadId);

  return (
    <div className="space-y-6" dir="rtl">
      
      {/* Forum Header Jumbotron */}
      <div className="bg-gradient-to-r from-[#171d2b] via-slate-900 to-slate-950 border border-[#2a2e39] p-6 rounded-3xl relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="absolute top-0 left-0 w-32 h-32 bg-blue-500/5 rounded-full filter blur-xl pointer-events-none" />
        <div className="space-y-1.5 z-10">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5.5 w-5.5 text-blue-400" />
            <h2 className="text-lg font-black text-white">تالار گفتگو و مجمع تبادل نظر طلاچیان</h2>
          </div>
          <p className="text-xs text-gray-400 max-w-2xl leading-relaxed">
            محیطی اشتراکی برای انتقال روش‌ها، محاسبات تجربی، تحلیل‌های تعهدی مظنه و تجربیات گرانبهای کف حجره صنف طلا. اعتبار کسب کنید و نظرات دیگر همکاران را نقد کنید.
          </p>
        </div>

        <button
          onClick={() => setShowNewTopicModal(true)}
          className="z-10 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500 text-white text-xs font-black py-2.5 px-4 rounded-xl shadow-md cursor-pointer flex items-center gap-1.5 transition-all"
        >
          <PlusCircle className="h-4.5 w-4.5" />
          <span>ثبت گفتگوی جدید (طرح موضوع)</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* RIGHT COLUMN: Sidebar Filters & Categories (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          
          {/* Search Box */}
          <div className="bg-[#131722] border border-[#2a2e39] rounded-2xl p-4 space-y-2">
            <span className="text-[11px] font-bold text-gray-500 block">جستجو در عناوین و برچسب‌ها</span>
            <div className="relative">
              <input
                type="text"
                placeholder="کلمه کلیدی یا برچسب..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#171d2b] border border-[#2a2e39] focus:border-blue-500 text-xs rounded-xl py-2.5 pl-3 pr-9 outline-none text-white font-medium"
              />
              <Search className="absolute right-3.5 top-3 h-4 w-4 text-gray-500" />
            </div>
          </div>

          {/* Categories Filter */}
          <div className="bg-[#131722] border border-[#2a2e39] rounded-2xl p-4 space-y-3">
            <span className="text-[11px] font-bold text-gray-500 block flex items-center gap-1.5">
              <Filter className="h-3.5 w-3.5 text-blue-400" />
              <span>فیلتر بر اساس تالارهای موضوعی</span>
            </span>

            <div className="space-y-1.5">
              {categories.map((cat, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setSelectedCategory(cat);
                    setActiveThreadId(null); // return to feed
                  }}
                  className={`w-full text-right py-2 px-3.5 rounded-xl text-xs font-bold transition-all flex items-center justify-between cursor-pointer border ${
                    selectedCategory === cat
                      ? 'bg-blue-500/10 border-blue-500/30 text-blue-400 shadow-sm'
                      : 'bg-[#171d2b]/40 border-transparent text-gray-400 hover:text-gray-300 hover:bg-[#171d2b]/80'
                  }`}
                >
                  <span>{cat}</span>
                  {selectedCategory === cat && (
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Guidelines info card */}
          <div className="bg-gradient-to-b from-[#131722] to-slate-950 border border-[#2a2e39] p-4 rounded-2xl space-y-2.5">
            <div className="flex items-center gap-1.5 text-amber-500">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span className="text-[11px] font-black">قوانین منشور حجره گفتمان:</span>
            </div>
            <p className="text-[10px] text-gray-400 leading-relaxed">
              این تالار شبیه‌ساز است؛ هرگونه تبلیغ کانال‌های سیگنال کاغذی، توهین به صنف طلا و جواهر، یا نوسان‌گیری با قیمت‌های ساختگی پیگرد دمو دارد! تجربیات معاملاتی خود را با احترام بنویسید.
            </p>
          </div>
        </div>

        {/* LEFT COLUMN: Threads Feed / Thread Detail (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          
          {activeThreadId && activeThread ? (
            /* THREAD DETAIL & COMMENTS */
            <div className="bg-[#131722] border border-[#2a2e39] rounded-2xl p-5 space-y-6">
              
              {/* Back to feed button */}
              <button
                onClick={() => setActiveThreadId(null)}
                className="text-xs text-gray-400 hover:text-white flex items-center gap-1 cursor-pointer bg-[#171d2b] px-3 py-1.5 rounded-lg border border-[#2a2e39]"
              >
                ← بازگشت به لیست گفتگوها
              </button>

              {/* Main Thread Content Card */}
              <div className="space-y-4 border-b border-[#2a2e39] pb-5">
                <div className="flex justify-between items-start gap-4 flex-wrap">
                  <span className="bg-blue-500/15 text-blue-400 border border-blue-500/20 text-[9px] font-black px-2.5 py-1 rounded-full">
                    {activeThread.category}
                  </span>
                  <div className="flex items-center gap-2 text-[10px] text-gray-500 font-bold font-mono">
                    <Clock className="h-3.5 w-3.5" />
                    <span>{activeThread.timestamp}</span>
                  </div>
                </div>

                <h3 className="text-base font-black text-white leading-tight">
                  {activeThread.title}
                </h3>

                {/* Author profile block */}
                <div className="flex items-center gap-2.5 bg-[#171d2b] p-3 rounded-xl border border-white/5">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs shrink-0 ${activeThread.avatarColor}`}>
                    {activeThread.author[0]}
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-xs font-black text-white">{activeThread.author}</span>
                    <span className="text-[10px] text-gray-400 block">{activeThread.authorBadge}</span>
                  </div>
                </div>

                <p className="text-xs md:text-sm text-gray-300 leading-relaxed whitespace-pre-line text-justify">
                  {activeThread.content}
                </p>

                {/* Tags */}
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {activeThread.tags.map((tag, idx) => (
                    <span key={idx} className="bg-[#171d2b] border border-[#2a2e39] text-gray-400 text-[10px] font-semibold px-2 py-0.5 rounded-md flex items-center gap-1">
                      <Tag className="h-3 w-3 text-gray-500" />
                      <span>{tag}</span>
                    </span>
                  ))}
                </div>

                {/* Thread engagement stats */}
                <div className="flex items-center justify-between pt-3">
                  <button
                    onClick={(e) => handleLikeThread(activeThread.id, e)}
                    className={`flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-xl transition-all border cursor-pointer ${
                      activeThread.isLiked 
                        ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' 
                        : 'bg-[#171d2b] border-[#2a2e39] text-gray-400 hover:text-gray-300'
                    }`}
                  >
                    <ThumbsUp className={`h-4 w-4 ${activeThread.isLiked ? 'fill-current' : ''}`} />
                    <span>تایید مطلب ({activeThread.likes})</span>
                  </button>

                  <span className="text-[11px] text-gray-500 font-bold font-mono">
                    {activeThread.comments.length} نظر ثبت شده
                  </span>
                </div>
              </div>

              {/* Comments/Replies Feed Section */}
              <div className="space-y-4">
                <h4 className="text-xs font-black text-white border-r-2 border-blue-500 pr-2">تبادل نظر و پاسخ‌های معامله‌گران:</h4>

                {activeThread.comments.length === 0 ? (
                  <p className="text-xs text-gray-500 py-6 text-center">هنوز نظری ثبت نشده است. اولین نفری باشید که تجربه خود را می‌نویسد!</p>
                ) : (
                  <div className="space-y-3">
                    {activeThread.comments.map(comment => (
                      <div key={comment.id} className="bg-[#171d2b]/60 border border-[#2a2e39]/80 p-3.5 rounded-2xl space-y-2">
                        <div className="flex justify-between items-center text-[10px] text-gray-500">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-gray-300">{comment.author}</span>
                            <span className="text-[9px] bg-slate-800 text-gray-400 px-1.5 py-0.5 rounded">{comment.authorBadge}</span>
                          </div>
                          <span className="font-mono">{comment.timestamp}</span>
                        </div>
                        <p className="text-xs text-gray-300 leading-relaxed">
                          {comment.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add Comment Reply Form */}
              <form onSubmit={handleAddComment} className="border-t border-[#2a2e39] pt-4 space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-400 block">دیدگاه یا تجربه شما درباره این موضوع:</label>
                  <textarea
                    placeholder="دیدگاه خود را محترمانه بنویسید (استراتژی، تجربه یا مخالفت با محاسبات)..."
                    rows={3}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    required
                    className="w-full bg-[#171d2b] border border-[#2a2e39] focus:border-blue-500 text-xs rounded-xl py-2.5 px-3.5 text-white outline-none leading-relaxed placeholder:text-gray-600"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500 text-white text-xs font-black py-2 px-4 rounded-xl cursor-pointer flex items-center gap-1 transition-all"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>ارسال پاسخ به حجره</span>
                  </button>
                </div>
              </form>

            </div>
          ) : (
            /* FEED THREADS LIST */
            <div className="space-y-4">
              
              {filteredThreads.length === 0 ? (
                <div className="bg-[#131722] border border-[#2a2e39] rounded-2xl p-12 text-center text-gray-500 space-y-2">
                  <p>هیچ گفتگویی در دسته‌بندی فعلی با کلمه کلیدی شما یافت نشد.</p>
                  <button
                    onClick={() => {
                      setSelectedCategory('همه');
                      setSearchQuery('');
                    }}
                    className="text-xs text-blue-400 hover:underline font-bold cursor-pointer"
                  >
                    ریست فیلترها
                  </button>
                </div>
              ) : (
                filteredThreads.map(thread => (
                  <div
                    key={thread.id}
                    onClick={() => {
                      setActiveThreadId(thread.id);
                      setCommentText('');
                    }}
                    className="bg-[#131722] border border-[#2a2e39] rounded-2xl p-5 hover:border-blue-500/40 transition-all duration-300 cursor-pointer space-y-3 relative group"
                  >
                    <div className="flex justify-between items-start gap-4 flex-wrap">
                      <span className="bg-[#171d2b] text-gray-400 border border-[#2a2e39] text-[9px] font-bold px-2.5 py-0.5 rounded-full">
                        {thread.category}
                      </span>
                      <span className="text-[10px] text-gray-500 font-mono">{thread.timestamp}</span>
                    </div>

                    <h3 className="text-sm font-black text-white group-hover:text-blue-400 transition-colors leading-snug">
                      {thread.title}
                    </h3>

                    <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed">
                      {thread.content}
                    </p>

                    {/* Author block & engagement highlights */}
                    <div className="flex items-center justify-between border-t border-[#2a2e39]/60 pt-3 flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center font-black text-[10px] ${thread.avatarColor}`}>
                          {thread.author[0]}
                        </div>
                        <span className="text-[11px] font-black text-gray-300">{thread.author}</span>
                        <span className="text-[9px] text-gray-500 hidden sm:inline">({thread.authorBadge})</span>
                      </div>

                      <div className="flex items-center gap-3">
                        {/* Likes counter */}
                        <button
                          onClick={(e) => handleLikeThread(thread.id, e)}
                          className={`flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                            thread.isLiked 
                              ? 'bg-blue-500/10 border-blue-500/30 text-blue-400 font-black' 
                              : 'bg-[#171d2b]/60 border-transparent text-gray-500 hover:text-gray-300'
                          }`}
                        >
                          <ThumbsUp className="h-3 w-3" />
                          <span>{thread.likes}</span>
                        </button>

                        {/* Comments counter */}
                        <span className="text-[10px] text-gray-500 font-bold font-mono bg-[#171d2b] px-2.5 py-1 rounded-lg border border-[#2a2e39]/50 flex items-center gap-1">
                          <MessageSquare className="h-3 w-3 text-gray-600" />
                          <span>{thread.comments.length} نظر</span>
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

        </div>

      </div>

      {/* NEW TOPIC MODAL */}
      {showNewTopicModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" dir="rtl">
          <div className="bg-[#131722] border border-[#2a2e39] w-full max-w-lg rounded-2xl p-6 shadow-2xl relative space-y-4">
            
            <div className="flex justify-between items-center border-b border-[#2a2e39] pb-3">
              <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                <PlusCircle className="h-4.5 w-4.5 text-blue-400" />
                <span>ثبت گفتگوی جدید در تالار گفتگو</span>
              </h3>
              <button
                onClick={() => setShowNewTopicModal(false)}
                className="text-gray-500 hover:text-white font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateTopic} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 block">عنوان اصلی گفتگو (جذاب و مختصر):</label>
                <input
                  type="text"
                  placeholder="مثال: روش کارآمد من در حباب‌گیری مثقال طلای ۱۸ عیار..."
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  required
                  className="w-full bg-[#171d2b] border border-[#2a2e39] focus:border-blue-500 text-xs rounded-xl py-2.5 px-3 text-white outline-none font-bold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 block">تالار مربوطه (کتگوری):</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full bg-[#171d2b] border border-[#2a2e39] text-xs rounded-xl py-2.5 px-2 text-white outline-none font-bold cursor-pointer"
                  >
                    {categories.slice(1).map((cat, idx) => (
                      <option key={idx} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 block">برچسب‌ها (با کاما جدا کنید):</label>
                  <input
                    type="text"
                    placeholder="مثال: حباب, طلاچی, روانشناسی"
                    value={newTagsString}
                    onChange={(e) => setNewTagsString(e.target.value)}
                    className="w-full bg-[#171d2b] border border-[#2a2e39] text-xs rounded-xl py-2.5 px-3 text-white outline-none font-semibold"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 block">محتوا و شرح تفصیلی گفتمان شما:</label>
                <textarea
                  placeholder="تجربه، روش یا سوال خود را با جزئیات بنویسید..."
                  rows={5}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  required
                  className="w-full bg-[#171d2b] border border-[#2a2e39] focus:border-blue-500 text-xs rounded-xl py-2.5 px-3 text-white outline-none leading-relaxed"
                />
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewTopicModal(false)}
                  className="px-4 py-2 bg-[#171d2b] hover:bg-[#1f2638] text-gray-400 hover:text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500 text-white rounded-xl text-xs font-black cursor-pointer shadow-md"
                >
                  انتشار مطلب در تالار
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}

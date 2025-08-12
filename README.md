# Railway Rules Chatbot

An AI-powered chatbot for Indian Railway rules and regulations with accurate answers and proper rule citations.

## 🚀 Features

- **Intelligent RAG System**: Priority-based search (Basic Rules > CPO Circulars > Master Circulars > Source Rules)
- **User Authentication**: Email-based registration with daily question limits
- **Admin Dashboard**: User management, rule uploads, and analytics
- **Comprehensive Coverage**: IREC, IREM, D&AR, Pension Rules, Pass Rules, Model SOP, and more
- **Accurate Citations**: Every answer includes proper rule references and source documents
- **Modern UI**: Responsive design built with Next.js 14 and Tailwind CSS

## 🏗️ Tech Stack

- **Frontend**: Next.js 14 with TypeScript & Tailwind CSS
- **Backend**: Next.js API Routes (full-stack approach)
- **Database**: Supabase PostgreSQL with pgvector extension
- **Authentication**: Supabase Auth
- **AI/ML**: OpenAI GPT-4o-mini & text-embedding-3-small
- **Deployment**: Vercel + Supabase

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (version 18 or higher)
- **npm** or **yarn**
- **Git**

You'll also need accounts for:
- **Supabase** (free tier available)
- **OpenAI** (API access with credits)
- **Vercel** (for deployment, free tier available)

## 🛠️ Installation & Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd railway-rules-chatbot
```

### 2. Install Dependencies

```bash
npm install
# or
yarn install
```

### 3. Environment Variables Setup

Copy the environment template:

```bash
cp .env.example .env.local
```

Fill in your environment variables in `.env.local`:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key

# Next.js Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_nextauth_secret

# Rate Limiting
DEFAULT_DAILY_QUESTION_LIMIT=20

# Admin Configuration
ADMIN_EMAIL=admin@example.com
```

### 4. Database Setup

#### Supabase Setup:

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Go to Settings > API to get your URL and keys
3. Enable the pgvector extension:
   - Go to Database > Extensions
   - Search for "vector" and enable it

#### Database Schema:

Run the database setup script (will be created in Phase 1, Days 5-7):

```bash
npm run db:setup
```

### 5. OpenAI Setup

1. Create an OpenAI account at [platform.openai.com](https://platform.openai.com)
2. Add billing information and credits ($20 recommended for testing)
3. Generate an API key from the API Keys section
4. Add the key to your `.env.local` file

### 6. Development Server

Start the development server:

```bash
npm run dev
# or
yarn dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📁 Project Structure

```
railway-rules-chatbot/
├── src/
│   ├── app/                    # Next.js 14 App Router
│   │   ├── page.tsx           # Main chat interface
│   │   ├── login/             # Authentication pages
│   │   ├── admin/             # Admin dashboard
│   │   └── api/               # API routes
│   ├── components/            # React components
│   │   ├── ui/                # Reusable UI components
│   │   ├── ChatInterface.tsx  # Main chat UI
│   │   └── ...
│   ├── lib/                   # Utility libraries
│   │   ├── supabase.ts        # Database connection
│   │   ├── openai.ts          # AI services
│   │   └── utils.ts           # Helper functions
│   ├── types/                 # TypeScript definitions
│   └── data/                  # Excel files and processed data
├── docs/                      # Documentation
├── scripts/                   # Setup and utility scripts
└── __tests__/                 # Test files
```

## 🔧 Development Phases

This project follows a 5-week development timeline:

### ✅ Phase 1: Foundation & Authentication (Week 1)
- [x] Project scaffolding and dependencies
- [x] TypeScript interfaces and types
- [x] Basic UI components and layout
- [ ] Supabase and OpenAI integration
- [ ] Database schema setup

### 📋 Phase 2: Data Processing System (Week 2)
- [ ] Excel processing pipeline
- [ ] Vector generation and storage
- [ ] Priority system implementation

### 📋 Phase 3: RAG System & Search (Week 3)
- [ ] Vector search implementation
- [ ] Answer generation system
- [ ] Complete RAG pipeline

### 📋 Phase 4: User Interface & Authentication (Week 4)
- [ ] Authentication system
- [ ] Chat interface
- [ ] Admin features

### 📋 Phase 5: Testing & Deployment (Week 5)
- [ ] Testing and QA
- [ ] Production deployment
- [ ] Launch and optimization

## 🚀 Usage

### For Users:
1. Register/login at `/login`
2. Ask questions about railway rules
3. Get accurate answers with proper citations
4. 20 questions per day limit (configurable by admin)

### For Admins:
1. Access admin dashboard at `/admin`
2. Manage users and question limits
3. Upload new rule files
4. Monitor usage analytics

## 📊 Data Sources

The system processes 7 types of railway documentation:

1. **Basic Rules** (Priority 1) - Manual updates
2. **CPO Circulars** (Priority 2) - Official updates
3. **Master Circulars** (Priority 3) - Compiled rules
4. **IREC/IREM** (Priority 4) - Source rules
5. **D&AR Rules** (Priority 4) - Source rules
6. **Pension Rules** (Priority 4) - Source rules
7. **Pass Rules & Model SOP** (Priority 4) - Source rules

## 💰 Cost Estimation

### Monthly Operational Costs:
- **Supabase**: $0 (free tier - 500MB)
- **Vercel**: $0 (free tier)
- **OpenAI API**: $20-40 (based on usage)
- **Total**: $20-40/month

## 🧪 Testing

Run the test suite:

```bash
npm run test
npm run test:e2e
```

## 🚀 Deployment

### Vercel Deployment:

1. Connect your GitHub repository to Vercel
2. Add environment variables in Vercel dashboard
3. Deploy automatically on push to main branch

### Environment Variables for Production:

Make sure to set all environment variables in your Vercel dashboard matching your `.env.local` file.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Check the documentation in `/docs`
- Create an issue on GitHub
- Contact the development team

## 🔄 Updates

The system supports regular updates:
- **Basic Rules**: Monthly or as needed
- **CPO Circulars**: When new circulars are issued
- **Source Rules**: Annual updates if needed

---

**Built for Indian Railway employees and enthusiasts** 🚂

*Accurate • Reliable • Up-to-date*

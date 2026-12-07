import React, { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import LoadingSkeleton from './components/common/LoadingSkeleton';
import RequireSignIn from './components/common/RequireSignIn';
import { ListProvider } from './context/ListContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import HomePage from './pages/HomePage';
import { findMovieByRouteSegment } from './utils/mediaRoutes';

const MoviesPage=lazy(()=>import('./pages/MoviesPage'));
const SeriesPage=lazy(()=>import('./pages/SeriesPage'));
const DetailsPage=lazy(()=>import('./pages/DetailsPage'));
const PlayerPage=lazy(()=>import('./pages/PlayerPage'));
const MyListPage=lazy(()=>import('./pages/MyListPage'));
const SearchPage=lazy(()=>import('./pages/SearchPage'));
const SignInPage=lazy(()=>import('./pages/SignInPage'));
const DiscoverPage=lazy(()=>import('./pages/DiscoverPage'));
const ProfilePage=lazy(()=>import('./pages/ProfilePage'));

function PageFrame({children}) { return <motion.div className="page-transition" initial={{opacity:0,y:5}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:.2}}>{children}</motion.div>; }

function AppContent() {
  const location=useLocation();
  const player=location.pathname.toLowerCase().startsWith('/watch/');
  const signInPage=location.pathname.toLowerCase()==='/sign-in';
  const {isSignedIn}=useAuth();

  useEffect(()=>{
    window.scrollTo(0,0);
  },[location.pathname]);

  useEffect(()=>{
    const match=location.pathname.match(/^\/(?:movie|series|watch)\/([^/]+)/i);
    if(match){
      document.title=findMovieByRouteSegment(match[1])?.title||'Bingeo';
    } else document.title=signInPage?'Sign-In | Bingeo':'Bingeo';
  },[location.pathname,signInPage]);

  const protect=page=><RequireSignIn><PageFrame>{page}</PageFrame></RequireSignIn>;
  return <ListProvider>
    {isSignedIn&&!signInPage&&!player&&<Navbar/>}
    <Suspense fallback={<main className="home-content"><LoadingSkeleton/><LoadingSkeleton/><LoadingSkeleton/></main>}>
      <Routes location={location}>
          <Route path="/" element={protect(<HomePage/>)}/>
          <Route path="/Home" element={protect(<HomePage/>)}/>
          <Route path="/Discover" element={protect(<DiscoverPage/>)}/>
          <Route path="/Movies" element={protect(<MoviesPage/>)}/>
          <Route path="/Series" element={protect(<SeriesPage/>)}/>
          <Route path="/Series/:id" element={protect(<DetailsPage/>)}/>
          <Route path="/Movie/:id" element={protect(<DetailsPage/>)}/>
          <Route path="/Watch/:id" element={<RequireSignIn><PlayerPage/></RequireSignIn>}/>
          <Route path="/My-List" element={protect(<MyListPage/>)}/>
          <Route path="/Profile" element={protect(<ProfilePage/>)}/>
          <Route path="/Search" element={protect(<SearchPage/>)}/>
          <Route path="/Sign-In" element={<PageFrame><SignInPage/></PageFrame>}/>
          <Route path="*" element={<Navigate to={isSignedIn?'/Home':'/Sign-In'} replace/>}/>
      </Routes>
    </Suspense>
    {isSignedIn&&!signInPage&&!player&&<Footer/>}
  </ListProvider>;
}

export default function App() { return <AuthProvider><AppContent/></AuthProvider>; }

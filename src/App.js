import React, { lazy, Suspense } from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import LoadingSkeleton from './components/common/LoadingSkeleton';
import { ListProvider } from './context/ListContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import RequireSignIn from './components/common/RequireSignIn';
const HomePage=lazy(()=>import('./pages/HomePage'));
const MoviesPage=lazy(()=>import('./pages/MoviesPage'));
const SeriesPage=lazy(()=>import('./pages/SeriesPage'));
const DetailsPage=lazy(()=>import('./pages/DetailsPage'));
const PlayerPage=lazy(()=>import('./pages/PlayerPage'));
const MyListPage=lazy(()=>import('./pages/MyListPage'));
const SearchPage=lazy(()=>import('./pages/SearchPage'));
const SignInPage=lazy(()=>import('./pages/SignInPage'));
function PageFrame({children}) { return <motion.div className="page-transition" initial={{opacity:0,y:5}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:.2}}>{children}</motion.div>; }
function AppContent() {
 const location=useLocation(), player=location.pathname.startsWith('/watch/');
 const {isSignedIn}=useAuth();
 useEffect(()=>{
   const match=location.pathname.match(/^\/movie\/([^/]+)/);
   if(match){
     import('./data/movies').then(({findMovie})=>{document.title=findMovie(match[1])?.title||'Bingeo';});
   } else document.title=location.pathname==='/sign-in'?'Sign in | Bingeo':'Bingeo';
 },[location.pathname]);
 const protect = page => <RequireSignIn><PageFrame>{page}</PageFrame></RequireSignIn>;
 return <ListProvider>{isSignedIn&&location.pathname!=='/sign-in'&&!player&&<Navbar/>}<Suspense fallback={<main className="home-content"><LoadingSkeleton/><LoadingSkeleton/><LoadingSkeleton/></main>}><AnimatePresence mode="wait"><Routes location={location} key={location.pathname}><Route path="/" element={<Navigate to={isSignedIn?'/movies':'/sign-in'} replace/>}/><Route path="/movies" element={protect(<MoviesPage/>)}/><Route path="/series" element={protect(<SeriesPage/>)}/><Route path="/movie/:id" element={protect(<DetailsPage/>)}/><Route path="/watch/:id" element={<RequireSignIn><PlayerPage/></RequireSignIn>}/><Route path="/my-list" element={protect(<MyListPage/>)}/><Route path="/search" element={protect(<SearchPage/>)}/><Route path="/sign-in" element={<PageFrame><SignInPage/></PageFrame>}/><Route path="*" element={<Navigate to={isSignedIn?'/movies':'/sign-in'} replace/>}/></Routes></AnimatePresence></Suspense>{isSignedIn&&location.pathname!=='/sign-in'&&!player&&<Footer/>}</ListProvider>;
}

export default function App() { return <AuthProvider><AppContent/></AuthProvider>; }

import React, { useState, useEffect, useMemo } from 'react';
import {
  Box, TextField, Button, Typography, Alert,
  InputAdornment, IconButton, Fade, Chip, Stack, Tabs, Tab,
  CircularProgress, Collapse, LinearProgress, Divider,
} from '@mui/material';
import {
  LockOutlined as LockIcon,
  Person as PersonIcon,
  Visibility, VisibilityOff,
  ArrowForward as ArrowForwardIcon,
  Email as EmailIcon,
  PersonAdd as PersonAddIcon,
  Login as LoginIcon,
  CheckCircle as CheckCircleIcon,
  BarChart as BarChartIcon,
  PieChart as PieChartIcon,
  ShowChart as ShowChartIcon,
  Security as SecurityIcon,
  Speed as SpeedIcon,
  CloudDone as CloudDoneIcon,
  Insights as InsightsIcon,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';

/* ─── Animated stat counter ─── */
function AnimatedNumber({ target, duration = 2200, suffix = '' }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let start = 0;
    const step = target / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { setCount(target); clearInterval(timer); }
      else setCount(Math.floor(start));
    }, 16);
    return () => clearInterval(timer);
  }, [target, duration]);
  return <>{count.toLocaleString()}{suffix}</>;
}

/* ─── Password strength ─── */
function PasswordStrength({ password }) {
  const strength = useMemo(() => {
    if (!password) return { score: 0, label: '', color: '#475569' };
    let s = 0;
    if (password.length >= 6) s++;
    if (password.length >= 8) s++;
    if (/[A-Z]/.test(password)) s++;
    if (/[0-9]/.test(password)) s++;
    if (/[^A-Za-z0-9]/.test(password)) s++;
    const levels = [
      { label: 'อ่อนมาก', color: '#f43f5e' },
      { label: 'อ่อน', color: '#fb923c' },
      { label: 'พอใช้', color: '#facc15' },
      { label: 'ดี', color: '#34d399' },
      { label: 'แข็งแรงมาก', color: '#22d3ee' },
    ];
    return { score: s, ...levels[Math.min(s, 5) - 1] || levels[0] };
  }, [password]);

  if (!password) return null;
  return (
    <Box sx={{ mt: -1, mb: 1.5, px: 0.5 }}>
      <LinearProgress
        variant="determinate"
        value={(strength.score / 5) * 100}
        sx={{
          height: 3, borderRadius: 2, bgcolor: 'rgba(255,255,255,0.04)',
          '& .MuiLinearProgress-bar': { bgcolor: strength.color, borderRadius: 2, transition: 'all 0.4s ease' },
        }}
      />
      <Typography variant="caption" sx={{ color: strength.color, fontSize: '0.62rem', mt: 0.3, display: 'block', fontWeight: 500 }}>
        {strength.label}
      </Typography>
    </Box>
  );
}

/* ─── Color Palette ─── */
const palette = {
  bg1: '#030712',
  bg2: '#0c1222',
  bg3: '#111c33',
  accent1: '#06b6d4',
  accent2: '#0ea5e9',
  accent4: '#14b8a6',
  glow1: 'rgba(6,182,212,0.15)',
  glow3: 'rgba(139,92,246,0.10)',
  text1: '#f0f9ff',
  text3: 'rgba(100,116,139,0.8)',
  glass: 'rgba(8,20,40,0.65)',
  glassBorder: 'rgba(6,182,212,0.12)',
  inputBg: 'rgba(6,182,212,0.04)',
  inputBorder: 'rgba(6,182,212,0.08)',
};

function LoginPage() {
  const [tabIndex, setTabIndex] = useState(0);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { login, signUp } = useAuth();

  useEffect(() => { setMounted(true); }, []);

  const resetForm = () => {
    setEmail(''); setPassword(''); setDisplayName('');
    setConfirmPassword(''); setError(''); setSuccessMsg('');
  };

  const handleTabChange = (_, v) => { setTabIndex(v); resetForm(); };

  /* ─── Sign In ─── */
  const handleSignIn = async (e) => {
    e.preventDefault();
    if (!email || !password) { setError('กรุณากรอก Email และ Password'); return; }
    setIsLoading(true); setError(''); setSuccessMsg('');
    try {
      const result = await login(email, password);
      if (!result.success) {
        setError(result.error === 'Invalid login credentials' ? 'Email หรือ Password ไม่ถูกต้อง' : result.error);
      }
    } catch (err) {
      setError(err.message || 'เกิดข้อผิดพลาด กรุณาลองใหม่');
    } finally {
      setIsLoading(false);
    }
  };

  /* ─── Sign Up ─── */
  const handleSignUp = async (e) => {
    e.preventDefault();
    if (!displayName || !email || !password || !confirmPassword) { setError('กรุณากรอกข้อมูลให้ครบทุกช่อง'); return; }
    if (password.length < 6) { setError('Password ต้องมีอย่างน้อย 6 ตัวอักษร'); return; }
    if (password !== confirmPassword) { setError('Password ไม่ตรงกัน'); return; }
    setIsLoading(true); setError(''); setSuccessMsg('');
    try {
      const result = await signUp(email, password, displayName);
      if (!result.success) { setError(result.error); }
      else if (result.needsConfirmation) {
        setSuccessMsg('สมัครสำเร็จ! กรุณาตรวจสอบ Email เพื่อยืนยันบัญชี แล้วกลับมา Sign In');
        setTabIndex(0); setPassword(''); setConfirmPassword(''); setDisplayName('');
      } else { setSuccessMsg('สมัครสำเร็จ! กำลังเข้าสู่ระบบ...'); }
    } catch (err) {
      setError(err.message || 'เกิดข้อผิดพลาด กรุณาลองใหม่');
    } finally {
      setIsLoading(false);
    }
  };

  /* ─── Input Style ─── */
  const inputSx = {
    mb: 2,
    '& .MuiOutlinedInput-root': {
      bgcolor: palette.inputBg,
      borderRadius: 2.5,
      color: palette.text1,
      transition: 'all 0.3s cubic-bezier(0.4,0,0.2,1)',
      '& fieldset': {
        borderColor: palette.inputBorder,
        transition: 'all 0.3s cubic-bezier(0.4,0,0.2,1)',
      },
      '&:hover fieldset': { borderColor: 'rgba(6,182,212,0.25)' },
      '&.Mui-focused fieldset': {
        borderColor: palette.accent1,
        boxShadow: `0 0 0 3px ${palette.glow1}`,
      },
      '&:hover': { bgcolor: 'rgba(6,182,212,0.06)' },
    },
    '& .MuiFormHelperText-root': { color: '#f43f5e' },
    '& .MuiInputLabel-root': { color: palette.text3 },
  };

  const features = [
    { icon: <BarChartIcon />, title: 'Dashboard Analytics', desc: 'KPI Cards พร้อม 6+ กราฟแบบ Interactive' },
    { icon: <PieChartIcon />, title: 'Customer Insights', desc: 'วิเคราะห์พฤติกรรมลูกค้าเชิงลึก' },
    { icon: <ShowChartIcon />, title: 'Trend Analysis', desc: 'Regression, Moving Average, Forecasting' },
    { icon: <SecurityIcon />, title: 'Enterprise Security', desc: 'Supabase Auth + Row Level Security' },
    { icon: <SpeedIcon />, title: 'Real-time Sync', desc: 'CRUD Operations กับ PostgreSQL Cloud' },
    { icon: <CloudDoneIcon />, title: 'Cloud Database', desc: 'ข้อมูลปลอดภัยบน Supabase PostgreSQL' },
  ];

  return (
    <Box sx={{
      minHeight: '100vh', display: 'flex',
      background: `linear-gradient(145deg, ${palette.bg1} 0%, ${palette.bg2} 40%, ${palette.bg3} 100%)`,
      position: 'relative', overflow: 'hidden',
    }}>

      {/* ═══ ANIMATED BACKGROUND LAYERS ═══ */}

      {/* Dot matrix */}
      <Box sx={{
        position: 'absolute', inset: 0, opacity: 0.025,
        backgroundImage: 'radial-gradient(circle, rgba(6,182,212,0.6) 1px, transparent 1px)',
        backgroundSize: '32px 32px',
      }} />

      {/* Cyan orb */}
      <Box sx={{
        position: 'absolute', top: '-15%', right: '15%', width: 700, height: 700, borderRadius: '50%',
        background: `radial-gradient(circle, ${palette.glow1} 0%, transparent 65%)`,
        filter: 'blur(20px)',
        animation: 'orbCyan 16s ease-in-out infinite',
        '@keyframes orbCyan': {
          '0%, 100%': { transform: 'translate(0, 0) scale(1)', opacity: 0.7 },
          '33%': { transform: 'translate(-80px, 50px) scale(1.15)', opacity: 1 },
          '66%': { transform: 'translate(40px, -30px) scale(0.9)', opacity: 0.6 },
        },
      }} />

      {/* Violet orb */}
      <Box sx={{
        position: 'absolute', bottom: '-10%', left: '5%', width: 550, height: 550, borderRadius: '50%',
        background: `radial-gradient(circle, ${palette.glow3} 0%, transparent 65%)`,
        filter: 'blur(30px)',
        animation: 'orbViolet 20s ease-in-out infinite',
        '@keyframes orbViolet': {
          '0%, 100%': { transform: 'translate(0, 0) scale(1)' },
          '50%': { transform: 'translate(60px, -60px) scale(1.2)' },
        },
      }} />

      {/* Teal orb */}
      <Box sx={{
        position: 'absolute', top: '40%', left: '40%', width: 400, height: 400, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(20,184,166,0.06) 0%, transparent 65%)',
        filter: 'blur(15px)',
        animation: 'orbTeal 12s ease-in-out infinite',
        '@keyframes orbTeal': {
          '0%, 100%': { transform: 'translate(-50%, -50%) scale(1)' },
          '50%': { transform: 'translate(-30%, -70%) scale(1.1)' },
        },
      }} />

      {/* Glow line */}
      <Box sx={{
        position: 'absolute', top: '30%', left: 0, right: 0, height: 1,
        background: `linear-gradient(90deg, transparent 0%, ${palette.glow1} 30%, rgba(14,165,233,0.12) 50%, ${palette.glow1} 70%, transparent 100%)`,
        opacity: 0.4,
        animation: 'lineGlow 6s ease-in-out infinite',
        '@keyframes lineGlow': {
          '0%, 100%': { opacity: 0.2 },
          '50%': { opacity: 0.5 },
        },
      }} />

      {/* ═══ LEFT PANEL ═══ */}
      <Box sx={{
        display: { xs: 'none', md: 'flex' },
        flex: 1, flexDirection: 'column', justifyContent: 'center',
        px: { md: 6, lg: 10 }, position: 'relative', zIndex: 1,
      }}>
        <Fade in={mounted} timeout={900}>
          <Box>
            {/* Brand */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 5 }}>
              <Box sx={{
                width: 60, height: 60, borderRadius: '18px',
                background: `linear-gradient(135deg, ${palette.accent1} 0%, ${palette.accent2} 50%, ${palette.accent4} 100%)`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 8px 40px rgba(6,182,212,0.45), inset 0 1px 0 rgba(255,255,255,0.2)',
                animation: 'brandPulse 4s ease-in-out infinite',
                '@keyframes brandPulse': {
                  '0%, 100%': { boxShadow: '0 8px 40px rgba(6,182,212,0.4)' },
                  '50%': { boxShadow: '0 12px 56px rgba(6,182,212,0.65)' },
                },
              }}>
                <InsightsIcon sx={{ color: 'white', fontSize: 32 }} />
              </Box>
              <Box>
                <Typography sx={{
                  fontSize: '2.2rem', fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1.1,
                  background: `linear-gradient(135deg, #ffffff 0%, ${palette.accent1} 100%)`,
                  backgroundClip: 'text', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                }}>
                  SalesVista
                </Typography>
                <Typography sx={{ fontSize: '0.78rem', color: palette.text3, fontWeight: 500, letterSpacing: '0.05em' }}>
                  E-COMMERCE ANALYTICS PLATFORM
                </Typography>
              </Box>
            </Box>

            {/* Tagline */}
            <Typography sx={{
              fontSize: { md: '2.2rem', lg: '2.8rem' }, fontWeight: 800,
              lineHeight: 1.25, mb: 1.5, letterSpacing: '-0.02em',
              background: `linear-gradient(135deg, #ffffff 0%, #e0f2fe 30%, ${palette.accent1} 100%)`,
              backgroundClip: 'text', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            }}>
              วิเคราะห์ยอดขาย<br />อย่างมืออาชีพ
            </Typography>
            <Typography sx={{
              fontSize: '1.05rem', color: palette.text3, mb: 5,
              maxWidth: 440, lineHeight: 1.8,
            }}>
              แพลตฟอร์มวิเคราะห์ข้อมูลการขาย E-commerce แบบครบวงจร
              ด้วย Dashboard, Charts และ AI-powered Insights
            </Typography>

            {/* Stats */}
            <Stack direction="row" spacing={5} sx={{ mb: 6 }}>
              {[
                { value: 20, suffix: '+', label: 'Features' },
                { value: 6, suffix: '+', label: 'Charts' },
                { value: 99.9, suffix: '%', label: 'Uptime' },
              ].map((stat, i) => (
                <Box key={stat.label} sx={{ position: 'relative' }}>
                  <Typography sx={{
                    fontSize: '2rem', fontWeight: 800, lineHeight: 1,
                    background: `linear-gradient(135deg, ${palette.accent1} 0%, ${palette.accent2} 100%)`,
                    backgroundClip: 'text', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                  }}>
                    <AnimatedNumber target={stat.value} suffix={stat.suffix} />
                  </Typography>
                  <Typography sx={{ fontSize: '0.72rem', color: palette.text3, mt: 0.5, fontWeight: 500, letterSpacing: '0.04em' }}>
                    {stat.label}
                  </Typography>
                  {i < 2 && (
                    <Box sx={{
                      position: 'absolute', right: -20, top: '15%', height: '70%', width: 1,
                      bgcolor: 'rgba(6,182,212,0.15)',
                    }} />
                  )}
                </Box>
              ))}
            </Stack>

            {/* Feature grid */}
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
              {features.map((f, i) => (
                <Fade in={mounted} timeout={900 + i * 180} key={f.title}>
                  <Box sx={{
                    p: 2.2, borderRadius: 3,
                    bgcolor: 'rgba(6,182,212,0.03)',
                    border: '1px solid rgba(6,182,212,0.06)',
                    transition: 'all 0.35s cubic-bezier(0.4,0,0.2,1)',
                    cursor: 'default',
                    '&:hover': {
                      bgcolor: 'rgba(6,182,212,0.07)',
                      border: '1px solid rgba(6,182,212,0.2)',
                      transform: 'translateY(-3px)',
                      boxShadow: '0 8px 30px rgba(6,182,212,0.08)',
                    },
                  }}>
                    <Box sx={{
                      color: palette.accent1, mb: 0.8,
                      '& .MuiSvgIcon-root': { fontSize: 22 },
                    }}>
                      {f.icon}
                    </Box>
                    <Typography sx={{ fontSize: '0.82rem', fontWeight: 700, color: palette.text1, mb: 0.3 }}>
                      {f.title}
                    </Typography>
                    <Typography sx={{ fontSize: '0.68rem', color: palette.text3, lineHeight: 1.5 }}>
                      {f.desc}
                    </Typography>
                  </Box>
                </Fade>
              ))}
            </Box>
          </Box>
        </Fade>
      </Box>

      {/* ═══ RIGHT PANEL: AUTH CARD ═══ */}
      <Box sx={{
        width: { xs: '100%', md: 500 }, minHeight: '100vh',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        position: 'relative', zIndex: 1, p: { xs: 2, sm: 4 },
      }}>
        {/* Vertical glow edge */}
        <Box sx={{
          display: { xs: 'none', md: 'block' },
          position: 'absolute', left: 0, top: '10%', bottom: '10%', width: 1,
          background: 'linear-gradient(180deg, transparent 0%, rgba(6,182,212,0.25) 30%, rgba(6,182,212,0.3) 50%, rgba(6,182,212,0.25) 70%, transparent 100%)',
        }} />

        <Fade in={mounted} timeout={700}>
          <Box sx={{
            width: '100%', maxWidth: 420,
            p: { xs: 3, sm: 4.5 },
            borderRadius: 5,
            background: palette.glass,
            backdropFilter: 'blur(50px) saturate(180%)',
            border: `1px solid ${palette.glassBorder}`,
            boxShadow: `
              0 32px 64px rgba(0,0,0,0.5),
              0 0 0 1px rgba(6,182,212,0.05),
              inset 0 1px 0 rgba(255,255,255,0.04)
            `,
          }}>
            {/* Mobile logo */}
            <Box sx={{ display: { xs: 'flex', md: 'none' }, flexDirection: 'column', alignItems: 'center', mb: 3 }}>
              <Box sx={{
                width: 54, height: 54, borderRadius: '16px', mb: 1.5,
                background: `linear-gradient(135deg, ${palette.accent1} 0%, ${palette.accent2} 50%, ${palette.accent4} 100%)`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 8px 32px rgba(6,182,212,0.4)',
              }}>
                <InsightsIcon sx={{ color: 'white', fontSize: 28 }} />
              </Box>
              <Typography sx={{
                fontSize: '1.6rem', fontWeight: 800, letterSpacing: '-0.03em',
                background: `linear-gradient(135deg, #ffffff 0%, ${palette.accent1} 100%)`,
                backgroundClip: 'text', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
              }}>
                SalesVista
              </Typography>
            </Box>

            {/* Welcome text */}
            <Box sx={{ mb: 3.5, display: { xs: 'none', md: 'block' } }}>
              <Typography sx={{
                fontSize: '1.5rem', fontWeight: 800, mb: 0.5,
                background: 'linear-gradient(135deg, #ffffff 0%, #e0f2fe 100%)',
                backgroundClip: 'text', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
              }}>
                {tabIndex === 0 ? 'ยินดีต้อนรับกลับ' : 'สร้างบัญชีใหม่'}
              </Typography>
              <Typography sx={{ fontSize: '0.85rem', color: palette.text3 }}>
                {tabIndex === 0 ? 'เข้าสู่ระบบเพื่อดู Dashboard ของคุณ' : 'เริ่มต้นวิเคราะห์ข้อมูลการขายวันนี้'}
              </Typography>
            </Box>

            {/* Tabs */}
            <Tabs
              value={tabIndex}
              onChange={handleTabChange}
              variant="fullWidth"
              sx={{
                mb: 3.5,
                bgcolor: 'rgba(6,182,212,0.04)',
                borderRadius: 2.5,
                p: 0.5,
                minHeight: 44,
                border: '1px solid rgba(6,182,212,0.06)',
                '& .MuiTabs-indicator': {
                  background: `linear-gradient(90deg, ${palette.accent1}, ${palette.accent2})`,
                  height: '100%', borderRadius: 2, zIndex: 0,
                  boxShadow: '0 2px 12px rgba(6,182,212,0.3)',
                },
                '& .MuiTab-root': {
                  color: palette.text3, fontWeight: 600,
                  fontSize: '0.85rem', textTransform: 'none',
                  minHeight: 38, zIndex: 1,
                  transition: 'color 0.3s ease',
                  '&.Mui-selected': { color: '#ffffff' },
                },
              }}
            >
              <Tab icon={<LoginIcon sx={{ fontSize: 16 }} />} iconPosition="start" label="Sign In" />
              <Tab icon={<PersonAddIcon sx={{ fontSize: 16 }} />} iconPosition="start" label="Sign Up" />
            </Tabs>

            {/* Messages */}
            <Collapse in={!!error} sx={{ width: '100%' }}>
              <Alert severity="error" sx={{
                mb: 2, borderRadius: 2.5, fontSize: '0.82rem',
                bgcolor: 'rgba(244,63,94,0.1)',
                border: '1px solid rgba(244,63,94,0.2)',
                color: '#fda4af',
                '& .MuiAlert-icon': { color: '#f43f5e' },
              }} onClose={() => setError('')}>
                {error}
              </Alert>
            </Collapse>
            <Collapse in={!!successMsg} sx={{ width: '100%' }}>
              <Alert severity="success" icon={<CheckCircleIcon />}
                sx={{
                  mb: 2, borderRadius: 2.5, fontSize: '0.82rem',
                  bgcolor: 'rgba(6,182,212,0.08)',
                  border: '1px solid rgba(6,182,212,0.2)',
                  color: '#67e8f9',
                  '& .MuiAlert-icon': { color: palette.accent1 },
                }} onClose={() => setSuccessMsg('')}>
                {successMsg}
              </Alert>
            </Collapse>

            {/* ═══ SIGN IN FORM ═══ */}
            {tabIndex === 0 && (
              <Fade in timeout={350}>
                <Box component="form" onSubmit={handleSignIn}>
                  <Typography variant="caption" sx={{
                    color: palette.accent1, mb: 0.5, display: 'block',
                    fontWeight: 700, letterSpacing: '0.1em', fontSize: '0.68rem',
                  }}>
                    EMAIL
                  </Typography>
                  <TextField
                    fullWidth placeholder="you@example.com" type="email"
                    value={email} onChange={(e) => setEmail(e.target.value)}
                    autoFocus autoComplete="email"
                    InputProps={{
                      startAdornment: <InputAdornment position="start"><EmailIcon sx={{ color: palette.accent1, fontSize: 20, opacity: 0.6 }} /></InputAdornment>,
                    }}
                    sx={inputSx}
                  />

                  <Typography variant="caption" sx={{
                    color: palette.accent1, mb: 0.5, display: 'block',
                    fontWeight: 700, letterSpacing: '0.1em', fontSize: '0.68rem',
                  }}>
                    PASSWORD
                  </Typography>
                  <TextField
                    fullWidth placeholder="••••••••"
                    type={showPassword ? 'text' : 'password'}
                    value={password} onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    InputProps={{
                      startAdornment: <InputAdornment position="start"><LockIcon sx={{ color: palette.accent1, fontSize: 20, opacity: 0.6 }} /></InputAdornment>,
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton onClick={() => setShowPassword(!showPassword)}
                            sx={{ color: palette.text3, '&:hover': { color: palette.accent1 } }} size="small">
                            {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                    sx={{ ...inputSx, mb: 3 }}
                  />

                  <Button
                    type="submit" fullWidth variant="contained" disabled={isLoading}
                    endIcon={!isLoading ? <ArrowForwardIcon /> : undefined}
                    sx={{
                      py: 1.5, fontSize: '0.95rem', fontWeight: 700, borderRadius: 2.5,
                      background: `linear-gradient(135deg, ${palette.accent1} 0%, ${palette.accent2} 100%)`,
                      color: '#ffffff',
                      boxShadow: '0 4px 24px rgba(6,182,212,0.4)',
                      textTransform: 'none',
                      '&:hover': {
                        background: 'linear-gradient(135deg, #0891b2 0%, #0284c7 100%)',
                        boxShadow: '0 8px 36px rgba(6,182,212,0.55)',
                        transform: 'translateY(-2px)',
                      },
                      '&:active': { transform: 'translateY(0)' },
                      '&.Mui-disabled': {
                        background: 'rgba(6,182,212,0.2)',
                        color: 'rgba(255,255,255,0.4)',
                      },
                      transition: 'all 0.3s cubic-bezier(0.4,0,0.2,1)',
                    }}
                  >
                    {isLoading ? <CircularProgress size={22} sx={{ color: 'white' }} /> : 'Sign In'}
                  </Button>

                  <Divider sx={{ my: 2.5, borderColor: 'rgba(6,182,212,0.08)' }}>
                    <Chip label="หรือ" size="small" sx={{
                      bgcolor: 'rgba(6,182,212,0.06)',
                      color: palette.text3,
                      fontSize: '0.68rem',
                      border: '1px solid rgba(6,182,212,0.08)',
                    }} />
                  </Divider>

                  <Button
                    fullWidth variant="outlined" onClick={() => { setTabIndex(1); resetForm(); }}
                    sx={{
                      borderColor: 'rgba(6,182,212,0.15)',
                      color: palette.accent1,
                      textTransform: 'none', fontWeight: 600, borderRadius: 2.5,
                      '&:hover': {
                        borderColor: 'rgba(6,182,212,0.35)',
                        bgcolor: 'rgba(6,182,212,0.06)',
                      },
                      transition: 'all 0.3s ease',
                    }}
                  >
                    สร้างบัญชีใหม่
                  </Button>
                </Box>
              </Fade>
            )}

            {/* ═══ SIGN UP FORM ═══ */}
            {tabIndex === 1 && (
              <Fade in timeout={350}>
                <Box component="form" onSubmit={handleSignUp}>
                  <Typography variant="caption" sx={{
                    color: palette.accent4, mb: 0.5, display: 'block',
                    fontWeight: 700, letterSpacing: '0.1em', fontSize: '0.68rem',
                  }}>
                    DISPLAY NAME
                  </Typography>
                  <TextField
                    fullWidth placeholder="ชื่อที่ต้องการแสดง"
                    value={displayName} onChange={(e) => setDisplayName(e.target.value)}
                    autoFocus autoComplete="name"
                    InputProps={{
                      startAdornment: <InputAdornment position="start"><PersonIcon sx={{ color: palette.accent4, fontSize: 20, opacity: 0.6 }} /></InputAdornment>,
                    }}
                    sx={inputSx}
                  />

                  <Typography variant="caption" sx={{
                    color: palette.accent4, mb: 0.5, display: 'block',
                    fontWeight: 700, letterSpacing: '0.1em', fontSize: '0.68rem',
                  }}>
                    EMAIL
                  </Typography>
                  <TextField
                    fullWidth placeholder="you@example.com" type="email"
                    value={email} onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    InputProps={{
                      startAdornment: <InputAdornment position="start"><EmailIcon sx={{ color: palette.accent4, fontSize: 20, opacity: 0.6 }} /></InputAdornment>,
                    }}
                    sx={inputSx}
                  />

                  <Typography variant="caption" sx={{
                    color: palette.accent4, mb: 0.5, display: 'block',
                    fontWeight: 700, letterSpacing: '0.1em', fontSize: '0.68rem',
                  }}>
                    PASSWORD
                  </Typography>
                  <TextField
                    fullWidth placeholder="อย่างน้อย 6 ตัวอักษร"
                    type={showPassword ? 'text' : 'password'}
                    value={password} onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    InputProps={{
                      startAdornment: <InputAdornment position="start"><LockIcon sx={{ color: palette.accent4, fontSize: 20, opacity: 0.6 }} /></InputAdornment>,
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton onClick={() => setShowPassword(!showPassword)}
                            sx={{ color: palette.text3, '&:hover': { color: palette.accent4 } }} size="small">
                            {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                    sx={inputSx}
                  />
                  <PasswordStrength password={password} />

                  <Typography variant="caption" sx={{
                    color: palette.accent4, mb: 0.5, display: 'block',
                    fontWeight: 700, letterSpacing: '0.1em', fontSize: '0.68rem',
                  }}>
                    CONFIRM PASSWORD
                  </Typography>
                  <TextField
                    fullWidth placeholder="ยืนยัน Password"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    InputProps={{
                      startAdornment: <InputAdornment position="start"><LockIcon sx={{ color: palette.accent4, fontSize: 20, opacity: 0.6 }} /></InputAdornment>,
                    }}
                    sx={{ ...inputSx, mb: 0.5 }}
                    error={confirmPassword.length > 0 && password !== confirmPassword}
                    helperText={confirmPassword.length > 0 && password !== confirmPassword ? 'Password ไม่ตรงกัน' : ''}
                  />

                  <Button
                    type="submit" fullWidth variant="contained" disabled={isLoading}
                    endIcon={!isLoading ? <PersonAddIcon /> : undefined}
                    sx={{
                      py: 1.5, mt: 2, fontSize: '0.95rem', fontWeight: 700, borderRadius: 2.5,
                      background: `linear-gradient(135deg, ${palette.accent4} 0%, #0d9488 100%)`,
                      color: '#ffffff',
                      boxShadow: '0 4px 24px rgba(20,184,166,0.4)',
                      textTransform: 'none',
                      '&:hover': {
                        background: 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)',
                        boxShadow: '0 8px 36px rgba(20,184,166,0.55)',
                        transform: 'translateY(-2px)',
                      },
                      '&:active': { transform: 'translateY(0)' },
                      '&.Mui-disabled': {
                        background: 'rgba(20,184,166,0.2)',
                        color: 'rgba(255,255,255,0.4)',
                      },
                      transition: 'all 0.3s cubic-bezier(0.4,0,0.2,1)',
                    }}
                  >
                    {isLoading ? <CircularProgress size={22} sx={{ color: 'white' }} /> : 'Create Account'}
                  </Button>

                  <Divider sx={{ my: 2.5, borderColor: 'rgba(6,182,212,0.08)' }}>
                    <Chip label="หรือ" size="small" sx={{
                      bgcolor: 'rgba(6,182,212,0.06)',
                      color: palette.text3,
                      fontSize: '0.68rem',
                      border: '1px solid rgba(6,182,212,0.08)',
                    }} />
                  </Divider>

                  <Button
                    fullWidth variant="outlined" onClick={() => { setTabIndex(0); resetForm(); }}
                    sx={{
                      borderColor: 'rgba(6,182,212,0.15)',
                      color: palette.accent1,
                      textTransform: 'none', fontWeight: 600, borderRadius: 2.5,
                      '&:hover': {
                        borderColor: 'rgba(6,182,212,0.35)',
                        bgcolor: 'rgba(6,182,212,0.06)',
                      },
                      transition: 'all 0.3s ease',
                    }}
                  >
                    มีบัญชีอยู่แล้ว? Sign In
                  </Button>
                </Box>
              </Fade>
            )}

            {/* Footer */}
            <Box sx={{ mt: 3.5, textAlign: 'center' }}>
              <Stack direction="row" spacing={0.8} justifyContent="center" alignItems="center">
                <SecurityIcon sx={{ fontSize: 13, color: palette.accent1, opacity: 0.5 }} />
                <Typography sx={{ fontSize: '0.65rem', color: palette.text3, opacity: 0.7, letterSpacing: '0.02em' }}>
                  Secured by Supabase Auth & PostgreSQL
                </Typography>
              </Stack>
            </Box>
          </Box>
        </Fade>
      </Box>
    </Box>
  );
}

export default LoginPage;
import { AppBar, Box, Button, Container, Toolbar, Typography } from '@mui/material';
import { Link as RouterLink, NavLink, Outlet } from 'react-router-dom';
import { APP_NAV, SOURCE_EXTRACTOR_URL } from '@/app/constants/app-nav.constants';
import { BRAND_ASSETS, BRAND_FONT_FAMILY } from '@/app/constants/brand-assets.constants';

export function Layout() {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          backgroundImage: [
            'linear-gradient(rgba(15, 18, 28, 0.3), rgba(15, 18, 28, 0.2))',
            `url(${BRAND_ASSETS.meshBg})`,
          ].join(', '),
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
      >
        <Toolbar>
          <Box
            component={RouterLink}
            to="/"
            aria-label="Thermosolver home"
            sx={{
              display: 'flex',
              alignItems: 'center',
              color: 'inherit',
              textDecoration: 'none',
              mr: 4,
              minWidth: 0,
            }}
          >
            <Box
              component="img"
              src={BRAND_ASSETS.appIconSm}
              alt=""
              sx={{
                width: 64,
                height: 64,
                mr: 1.5,
                flexShrink: 0,
                objectFit: 'contain',
                aspectRatio: '1 / 1',
                display: 'block',
              }}
            />
            <Typography
              variant="h6"
              component="span"
              sx={{ fontWeight: 400, fontFamily: BRAND_FONT_FAMILY }}
            >
              Thermosolver
            </Typography>
          </Box>
          {APP_NAV.map((item) => (
            <Button
              key={item.path}
              component={NavLink}
              to={item.path}
              end={item.end}
              color="inherit"
              sx={{ '&.active': { bgcolor: 'rgba(255,255,255,0.18)' } }}
            >
              {item.label}
            </Button>
          ))}
          <Button
            color="inherit"
            href={SOURCE_EXTRACTOR_URL}
            sx={{ ml: 1 }}
          >
            Source Extractor
          </Button>
        </Toolbar>
      </AppBar>
      <Container maxWidth="xl" sx={{ flex: 1, py: 3 }}>
        <Outlet />
      </Container>
      <Box
        component="footer"
        sx={{
          borderTop: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
          color: 'text.secondary',
          py: 2.5,
          mt: 'auto',
        }}
      >
        <Container maxWidth="xl">
          <Typography variant="body2">
            Thermosolver — engineering thermodynamics &amp; heat transfer
          </Typography>
        </Container>
      </Box>
    </Box>
  );
}

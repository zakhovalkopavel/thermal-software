import MenuIcon from '@mui/icons-material/Menu';
import {
  AppBar,
  Box,
  Button,
  Container,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Toolbar,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { Link as RouterLink, NavLink, Outlet } from 'react-router-dom';
import { APP_NAV, SOURCE_EXTRACTOR_URL } from '@/app/constants/app-nav.constants';
import { BRAND_ASSETS, BRAND_FONT_FAMILY } from '@/app/constants/brand-assets.constants';
import { SITE_FOOTER } from '@/app/constants/site-footer.constants';
import { siteCopyrightText } from '@/app/utils/site-copyright-text.util';

const navButtonSx = {
  '&.active': { bgcolor: 'rgba(255,255,255,0.18)' },
} as const;

export function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = (): void => {
    setMenuOpen(false);
  };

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
        <Toolbar sx={{ gap: 1, minHeight: { xs: 64, sm: 72 } }}>
          <Box
            component={RouterLink}
            to="/"
            aria-label="Thermosolver home"
            sx={{
              display: 'flex',
              alignItems: 'center',
              color: 'inherit',
              textDecoration: 'none',
              mr: { xs: 1, md: 3 },
              minWidth: 0,
              flexShrink: 1,
            }}
          >
            <Box
              component="img"
              src={BRAND_ASSETS.appIconSm}
              alt=""
              sx={{
                width: { xs: 48, sm: 64 },
                height: { xs: 48, sm: 64 },
                mr: { xs: 1, sm: 1.5 },
                flexShrink: 0,
                objectFit: 'contain',
                aspectRatio: '1 / 1',
                display: 'block',
              }}
            />
            <Typography
              variant="h6"
              component="span"
              sx={{
                fontWeight: 400,
                fontFamily: BRAND_FONT_FAMILY,
                fontSize: { xs: '1.05rem', sm: '1.25rem' },
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              Thermosolver
            </Typography>
          </Box>

          <Box
            sx={{
              display: { xs: 'none', md: 'flex' },
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 0.25,
              ml: 'auto',
            }}
          >
            {APP_NAV.map((item) => (
              <Button
                key={item.path}
                component={NavLink}
                to={item.path}
                end={item.end}
                color="inherit"
                sx={navButtonSx}
              >
                {item.label}
              </Button>
            ))}
            <Button color="inherit" href={SOURCE_EXTRACTOR_URL} sx={{ ml: 0.5 }}>
              Source Extractor
            </Button>
          </Box>

          <IconButton
            color="inherit"
            edge="end"
            aria-label="Open navigation menu"
            aria-controls="app-nav-drawer"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
            sx={{ display: { xs: 'inline-flex', md: 'none' }, ml: 'auto' }}
          >
            <MenuIcon />
          </IconButton>
        </Toolbar>
      </AppBar>

      <Drawer
        id="app-nav-drawer"
        anchor="right"
        open={menuOpen}
        onClose={closeMenu}
        ModalProps={{ keepMounted: true }}
      >
        <Box sx={{ width: 280, pt: 1 }} role="navigation" aria-label="Main">
          <List>
            {APP_NAV.map((item) => (
              <ListItemButton
                key={item.path}
                component={NavLink}
                to={item.path}
                end={item.end}
                onClick={closeMenu}
                sx={{ '&.active': { bgcolor: 'action.selected' } }}
              >
                <ListItemText primary={item.label} />
              </ListItemButton>
            ))}
          </List>
          <Divider />
          <List>
            <ListItemButton
              component="a"
              href={SOURCE_EXTRACTOR_URL}
              onClick={closeMenu}
            >
              <ListItemText primary="Source Extractor" />
            </ListItemButton>
          </List>
        </Box>
      </Drawer>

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
            {siteCopyrightText()} {SITE_FOOTER.tagline}
          </Typography>
        </Container>
      </Box>
    </Box>
  );
}

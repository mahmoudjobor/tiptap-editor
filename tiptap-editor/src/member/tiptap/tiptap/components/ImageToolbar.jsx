import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  TextField,
  Typography,
  IconButton,
  Tooltip,
  Stack,
  Divider,
} from '@mui/material';
import {
  PhotoSizeSelectActual,
  AspectRatio,
  Delete,
  Fullscreen,
} from '@mui/icons-material';

const ImageToolbar = ({ editor, node, getPos }) => {
  const [dimensions, setDimensions] = useState({
    widthInches: 'auto',
    heightInches: 'auto',
    widthPixels: 'auto',
    heightPixels: 'auto',
  });
  const [isEditing, setIsEditing] = useState(false);

  // Extract dimensions from image attributes
  useEffect(() => {
    if (node && node.attrs) {
      const { src } = node.attrs;
      
      // Try to get dimensions from image element
      const img = document.querySelector(`img[src="${src}"]`);
      if (img) {
        const widthInches = img.getAttribute('data-width-inches') || 'auto';
        const heightInches = img.getAttribute('data-height-inches') || 'auto';
        const widthPixels = img.getAttribute('data-docx-width') || img.style.width?.replace('px', '') || 'auto';
        const heightPixels = img.getAttribute('data-docx-height') || img.style.height?.replace('px', '') || 'auto';
        
        setDimensions({
          widthInches,
          heightInches,
          widthPixels,
          heightPixels,
        });
      }
    }
  }, [node]);

  // Convert inches to pixels for CSS
  const inchesToPixels = (inches) => {
    const numInches = parseFloat(inches);
    if (isNaN(numInches)) return null;
    return Math.round(numInches * 96); // 96 pixels per inch
  };

  // Convert pixels to inches
  const pixelsToInches = (pixels) => {
    const numPixels = parseFloat(pixels);
    if (isNaN(numPixels)) return null;
    return (numPixels / 96).toFixed(2); // Convert to inches with 2 decimals
  };

  // Update image dimensions
  const updateImageDimensions = (newWidthInches, newHeightInches) => {
    if (!editor || !getPos) return;

    const widthPx = inchesToPixels(newWidthInches);
    const heightPx = inchesToPixels(newHeightInches);

    if (widthPx && heightPx) {
      // Update the image element directly
      const pos = getPos();
      const { src, alt } = node.attrs;
      
      editor.chain()
        .focus()
        .setNodeSelection(pos)
        .updateAttributes('image', {
          src,
          alt,
          style: `width: ${widthPx}px; height: ${heightPx}px; display: inline-block; margin: 6pt 0;`,
          'data-width-inches': newWidthInches,
          'data-height-inches': newHeightInches,
          'data-docx-width': widthPx,
          'data-docx-height': heightPx,
        })
        .run();

      // Update local state
      setDimensions({
        widthInches: newWidthInches,
        heightInches: newHeightInches,
        widthPixels: widthPx,
        heightPixels: heightPx,
      });
    }
  };

  // Handle dimension input changes
  const handleWidthChange = (value) => {
    const newWidth = parseFloat(value);
    if (!isNaN(newWidth) && newWidth > 0) {
      updateImageDimensions(value, dimensions.heightInches);
    }
  };

  const handleHeightChange = (value) => {
    const newHeight = parseFloat(value);
    if (!isNaN(newHeight) && newHeight > 0) {
      updateImageDimensions(dimensions.widthInches, value);
    }
  };

  // Reset to original dimensions
  const resetToOriginal = () => {
    if (!editor || !getPos) return;
    
    const img = document.querySelector(`img[src="${node.attrs.src}"]`);
    if (img) {
      const originalWidth = img.getAttribute('data-width-inches');
      const originalHeight = img.getAttribute('data-height-inches');
      
      if (originalWidth && originalHeight && originalWidth !== 'auto' && originalHeight !== 'auto') {
        updateImageDimensions(originalWidth, originalHeight);
      }
    }
  };

  // Delete image
  const deleteImage = () => {
    if (!editor || !getPos) return;
    
    // Get figure ID before deleting
    const figureId = node?.attrs?.figureId;
    
    const pos = getPos();
    editor.chain()
      .focus()
      .setNodeSelection(pos)
      .deleteSelection()
      .run();
    
    // Also remove from localStorage (sidebar)
    if (figureId) {
      console.log('🗑️ Deleting figure from sidebar:', figureId);
      try {
        const stored = localStorage.getItem('global-figures');
        if (stored) {
          const globalFigures = JSON.parse(stored);
          const updatedFigures = globalFigures.filter(fig => String(fig.id) !== String(figureId));
          localStorage.setItem('global-figures', JSON.stringify(updatedFigures));
          window.dispatchEvent(new CustomEvent('figures-updated', { detail: updatedFigures }));
          console.log('✅ Figure removed from sidebar');
        }
      } catch (e) {
        console.error('Error removing figure from localStorage:', e);
      }
    }
  };

  return (
    <Paper 
      elevation={3} 
      sx={{ 
        p: 2, 
        position: 'absolute', 
        zIndex: 1000,
        minWidth: 300,
        backgroundColor: 'white',
        border: '1px solid #e0e0e0',
      }}
    >
      <Stack spacing={2}>
        <Typography variant="h6" sx={{ fontSize: '14px', fontWeight: 'bold' }}>
          📐 Image Dimensions
        </Typography>
        
        <Divider />
        
        {/* Dimension Controls */}
        <Stack direction="row" spacing={2} alignItems="center">
          <Box sx={{ flex: 1 }}>
            <Typography variant="caption" color="textSecondary">
              Width (inches)
            </Typography>
            <TextField
              size="small"
              value={dimensions.widthInches}
              onChange={(e) => handleWidthChange(e.target.value)}
              placeholder="3.56"
              InputProps={{
                endAdornment: <Typography variant="caption">"</Typography>,
                style: { fontSize: '12px' }
              }}
              sx={{ width: '100%' }}
            />
          </Box>
          
          <Typography variant="body2" color="textSecondary">×</Typography>
          
          <Box sx={{ flex: 1 }}>
            <Typography variant="caption" color="textSecondary">
              Height (inches)
            </Typography>
            <TextField
              size="small"
              value={dimensions.heightInches}
              onChange={(e) => handleHeightChange(e.target.value)}
              placeholder="2.79"
              InputProps={{
                endAdornment: <Typography variant="caption">"</Typography>,
                style: { fontSize: '12px' }
              }}
              sx={{ width: '100%' }}
            />
          </Box>
        </Stack>

        {/* Pixel Information */}
        <Box sx={{ backgroundColor: '#f5f5f5', p: 1, borderRadius: 1 }}>
          <Typography variant="caption" color="textSecondary">
            Pixels: {dimensions.widthPixels} × {dimensions.heightPixels}
          </Typography>
        </Box>

        {/* Action Buttons */}
        <Stack direction="row" spacing={1} justifyContent="space-between">
          <Tooltip title="Reset to Original Size">
            <IconButton size="small" onClick={resetToOriginal}>
              <PhotoSizeSelectActual fontSize="small" />
            </IconButton>
          </Tooltip>
          
          <Tooltip title="Maintain Aspect Ratio">
            <IconButton size="small">
              <AspectRatio fontSize="small" />
            </IconButton>
          </Tooltip>
          
          <Tooltip title="Delete Image">
            <IconButton size="small" onClick={deleteImage} color="error">
              <Delete fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>
    </Paper>
  );
};

export default ImageToolbar;

import math
import os
from PIL import Image, ImageDraw, ImageFilter

def create_icon(size):
    # Render at 4x resolution for anti-aliasing
    scale = 4
    w = size * scale
    h = size * scale
    
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    # Outer margin
    pad = int(w * 0.08)
    rect = [pad, pad, w - pad, h - pad]
    radius = int(w * 0.24)
    
    # Red gradient badge: YouTube Studio red
    # Gradient from #FF1A24 (top) to #C40812 (bottom)
    badge = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    b_draw = ImageDraw.Draw(badge)
    b_draw.rounded_rectangle(rect, radius=radius, fill=(235, 20, 30, 255))
    
    # Add subtle vertical gradient
    for y in range(pad, h - pad):
        factor = (y - pad) / float(h - 2 * pad)
        # interpolate from (255, 35, 45) to (195, 10, 20)
        r = int(255 * (1 - factor) + 195 * factor)
        g = int(35 * (1 - factor) + 8 * factor)
        b = int(45 * (1 - factor) + 18 * factor)
        # scanline mask
        b_draw.line([(pad, y), (w - pad, y)], fill=(r, g, b, 255))
        
    # Clip to rounded rect
    mask = Image.new("L", (w, h), 0)
    m_draw = ImageDraw.Draw(mask)
    m_draw.rounded_rectangle(rect, radius=radius, fill=255)
    
    final_badge = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    final_badge.paste(badge, (0, 0), mask=mask)
    
    # Inner top highlight (subtle depth)
    highlight = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    h_draw = ImageDraw.Draw(highlight)
    inner_rect = [pad + int(scale * 1.5), pad + int(scale * 1.5), w - pad - int(scale * 1.5), h - pad - int(scale * 1.5)]
    h_draw.rounded_rectangle(inner_rect, radius=max(2, radius - int(scale * 1.5)), outline=(255, 255, 255, 60), width=int(scale * 1.5))
    final_badge = Image.alpha_composite(final_badge, highlight)
    
    # Draw Play Triangle + Metadata Lines Symbol
    # Left side: Play triangle (pure white)
    # Right side: 3 horizontal metadata lines (Title, Description, Tags) with rounded caps
    symbol_layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    s_draw = ImageDraw.Draw(symbol_layer)
    
    # Play button triangle on left
    # Center-left: x from 0.24 to 0.46, y centered
    tri_x0 = w * 0.22
    tri_x1 = w * 0.44
    tri_y0 = h * 0.32
    tri_y1 = h * 0.68
    tri_ym = h * 0.50
    
    play_poly = [
        (tri_x0, tri_y0),
        (tri_x1, tri_ym),
        (tri_x0, tri_y1)
    ]
    s_draw.polygon(play_poly, fill=(255, 255, 255, 255))
    
    # Subtle rounded join for play triangle tip
    tip_r = int(scale * 2.5)
    s_draw.ellipse([tri_x1 - tip_r, tri_ym - tip_r, tri_x1 + tip_r, tri_ym + tip_r], fill=(255, 255, 255, 255))
    s_draw.ellipse([tri_x0 - tip_r, tri_y0 - tip_r, tri_x0 + tip_r, tri_y0 + tip_r], fill=(255, 255, 255, 255))
    s_draw.ellipse([tri_x0 - tip_r, tri_y1 - tip_r, tri_x0 + tip_r, tri_y1 + tip_r], fill=(255, 255, 255, 255))
    
    # 3 Metadata lines on right (Title, Description, Tags)
    line_x0 = w * 0.52
    line_x1_title = w * 0.78
    line_x1_desc = w * 0.72
    line_x1_tags = w * 0.65
    
    lh = max(int(scale * 2.2), int(w * 0.065))
    
    # Title line (top)
    y1 = h * 0.35
    s_draw.rounded_rectangle([line_x0, y1 - lh/2, line_x1_title, y1 + lh/2], radius=lh/2, fill=(255, 255, 255, 255))
    
    # Description line (middle)
    y2 = h * 0.50
    s_draw.rounded_rectangle([line_x0, y2 - lh/2, line_x1_desc, y2 + lh/2], radius=lh/2, fill=(255, 255, 255, 220))
    
    # Tags line (bottom)
    y3 = h * 0.65
    s_draw.rounded_rectangle([line_x0, y3 - lh/2, line_x1_tags, y3 + lh/2], radius=lh/2, fill=(255, 255, 255, 180))
    
    # Composite symbol onto badge
    img = Image.alpha_composite(final_badge, symbol_layer)
    
    # Downsample with high quality Lanczos filter
    final_img = img.resize((size, size), Image.Resampling.LANCZOS)
    return final_img

os.makedirs('icons', exist_ok=True)
for s in [16, 32, 48, 128]:
    im = create_icon(s)
    path = f'icons/icon{s}.png'
    im.save(path, 'PNG')
    print(f'Generated {path} ({s}x{s})')

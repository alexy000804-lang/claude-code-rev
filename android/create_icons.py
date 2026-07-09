#!/usr/bin/env python3
import struct
import zlib
import os

def create_png(width, height, color='#00d4ff'):
    """Create a simple solid color PNG"""
    # Convert hex color to RGB
    r = int(color[1:3], 16)
    g = int(color[3:5], 16)
    b = int(color[5:7], 16)
    
    def png_chunk(chunk_type, data):
        chunk_len = len(data)
        chunk = struct.pack('>I', chunk_len) + chunk_type + data
        checksum = zlib.crc32(chunk_type + data)
        chunk += struct.pack('>I', checksum)
        return chunk
    
    # PNG signature
    signature = b'\x89PNG\r\n\x1a\n'
    
    # IHDR chunk
    ihdr_data = struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0)
    ihdr = png_chunk(b'IHDR', ihdr_data)
    
    # IDAT chunk (image data)
    raw_data = b''
    for y in range(height):
        raw_data += b'\x00'  # filter byte
        for x in range(width):
            raw_data += bytes([r, g, b])
    
    compressed = zlib.compress(raw_data, 9)
    idat = png_chunk(b'IDAT', compressed)
    
    # IEND chunk
    iend = png_chunk(b'IEND', b'')
    
    return signature + ihdr + idat + iend

# Create icons for different densities
sizes = {
    'hdpi': 72,
    'mdpi': 48,
    'xhdpi': 96,
    'xxhdpi': 144,
    'xxxhdpi': 192
}

base_path = '/workspace/android/app/src/main/res/mipmap-'
for density, size in sizes.items():
    png_data = create_png(size, size, '#00d4ff')
    path = f'{base_path}{density}/ic_launcher.png'
    with open(path, 'wb') as f:
        f.write(png_data)
    print(f'Created {path} ({size}x{size})')

print('All launcher icons created successfully!')
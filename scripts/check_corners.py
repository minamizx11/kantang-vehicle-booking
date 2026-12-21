# -*- coding: utf-8 -*-
"""ตรวจสอบสีคอร์นของภาพรถที่ดาวน์โหลดมา"""
from PIL import Image
import os

VEHICLES_DIR = r'c:\ระบบจองรถในวิทลัยการอาชีพกันตัง\public\images\vehicles'

files = ['toyota-revo.png', 'toyota-fortuner.png', 'toyota-commuter.png']

for f in files:
    path = os.path.join(VEHICLES_DIR, f)
    if not os.path.exists(path):
        print(f'{f}: ไม่พบไฟล์')
        continue
    with Image.open(path) as im:
        im = im.convert('RGBA')
        w, h = im.size
        corners = {
            'top-left': im.getpixel((0, 0)),
            'top-right': im.getpixel((w-1, 0)),
            'bottom-left': im.getpixel((0, h-1)),
            'bottom-right': im.getpixel((w-1, h-1)),
        }
        print(f'{f}: {w}x{h}px')
        for name, (r, g, b, a) in corners.items():
            print(f'  {name}: RGB=({r},{g},{b}) A={a}')

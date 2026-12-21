# -*- coding: utf-8 -*-
"""ตรวจสอบคุณภาพภาพรถทุกไฟล์ใน public/images/vehicles/
เงื่อนไข: เปิดเป็น PNG จริงได้, กว้าง >= 500px, มุม 4 มุมโปร่งใส (alpha = 0)
"""
from PIL import Image
import os
import glob

VEHICLES_DIR = r'c:\ระบบจองรถในวิทลัยการอาชีพกันตัง\public\images\vehicles'


def verify_png(path):
    with Image.open(path) as im:
        if im.format != 'PNG':
            return False, f'format={im.format} (ต้องเป็น PNG)'
        w, h = im.size
        if w < 500:
            return False, f'width={w}px (< 500px)'
        im = im.convert('RGBA')
        corners = [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]
        for cx, cy in corners:
            if im.getpixel((cx, cy))[3] != 0:
                return False, f'คอร์น ({cx},{cy}) alpha != 0'
        return True, f'{w}x{h}px OK'


def main():
    files = sorted(glob.glob(os.path.join(VEHICLES_DIR, '*.png')))
    print(f'พบไฟล์ PNG ทั้งหมด {len(files)} ไฟล์ใน {VEHICLES_DIR}\n')
    all_ok = True
    for fp in files:
        name = os.path.basename(fp)
        size = os.path.getsize(fp)
        try:
            ok, msg = verify_png(fp)
        except Exception as e:
            ok, msg = False, f'เปิดไฟล์ล้มเหลว: {e}'
        flag = 'PASS' if ok else 'FAIL'
        if not ok:
            all_ok = False
        print(f'{flag} | {name} | {size // 1024} KB | {msg}')
    print()
    print('ผลรวม:', 'ทุกไฟล์ผ่านเกณฑ์' if all_ok else 'มีไฟล์ที่ไม่ผ่านเกณฑ์')


if __name__ == '__main__':
    main()

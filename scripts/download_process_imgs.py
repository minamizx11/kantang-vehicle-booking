# -*- coding: utf-8 -*-
"""
ดาวน์โหลดภาพตัวรถเต็มคันมุม 3/4 จากเว็บผู้ผลิตไทย
ประมวลผลเป็น PNG พื้นโปร่งใส และตรวจสอบคุณภาพก่อนอัปเดต seed.ts
"""
import re
import os
import sys
import requests
from io import BytesIO
from PIL import Image
import numpy as np

VEHICLES_DIR = r'c:\ระบบจองรถในวิทลัยการอาชีพกันตัง\public\images\vehicles'

# (รหัสรถ, ชื่อไฟล์เป้าหมาย, URL รูปภาพโดยตรง, คำอธิบาย)
TARGETS = [
    # CAR-003 Toyota Hilux Revo (ใช้ภาพจาก Hilux Travo Overland gallery แทน เนื่องจาก Revo เปลี่ยนชื่อเป็น Travo)
    ('CAR-003', 'toyota-revo.png',
     'https://www.toyota.co.th/media/product/series/gallery/large/428151bc905d427d51f6d988577d079b3ec6f7dd45c70a9d8806369aad737757.webp?v=762',
     'Toyota Hilux Travo Overland - เต็มคันมุม 3/4 (จาก gallery หน้าเว็บ Toyota)'),

    # CAR-005 Toyota Fortuner - จาก Fortuner Legender gallery
    ('CAR-005', 'toyota-fortuner.png',
     'https://www.toyota.co.th/media/product/series/gallery/large/084460485f3af5a0247ad8eace4295e4742f99a8a0a2c740c0eb4379c32d5cbc.webp?v=762',
     'Toyota Fortuner Legender - เต็มคันมุม 3/4 (จาก gallery หน้าเว็บ Toyota)'),
]

HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,image/avif,image/webp,image/*,*/*;q=0.8',
    'Accept-Language': 'th-TH,th;q=0.9,en-US;q=0.8,en;q=0.7',
}

SESSION = requests.Session()
SESSION.headers.update(HEADERS)


def download_image(url):
    r = SESSION.get(url, timeout=60)
    r.raise_for_status()
    return Image.open(BytesIO(r.content)).convert('RGBA')


def remove_white_bg(img, tolerance=100):
    """ตัดพื้นหลังรอบนอกแบบ flood-fill จาก 4 มุม ให้โปร่งใส
    รองรับพื้นหลังหลายสี (เช่น-gradient) โดยลบพิกเซลที่มีสีใกล้เคียง
    กับสีใดสีหนึ่งของ 4 มุม ด้วย tolerance สูง
    """
    img = img.convert('RGBA')
    arr = np.array(img)
    h, w, _ = arr.shape

    # สีของ 4 มุม
    corner_colors = [
        arr[0, 0, :3].astype(float),
        arr[0, w - 1, :3].astype(float),
        arr[h - 1, 0, :3].astype(float),
        arr[h - 1, w - 1, :3].astype(float),
    ]

    # สร้าง mask: พิกเซลที่มีสีใกล้เคียงกับสีของมุมใดมุมหนึ่ง
    bg_mask = np.zeros((h, w), dtype=bool)
    for c in corner_colors:
        dist = np.linalg.norm(arr[:, :, :3].astype(float) - c, axis=2)
        bg_mask |= (dist < tolerance * 2.55)  # tolerance 0-100 -> 0-255

    # ขยาย mask ด้วย flood-fill จาก 4 มุมเพื่อเชื่อมพื้นที่ที่ถูกลบ
    visited = np.zeros((h, w), dtype=bool)
    stack = [(0, 0), (0, w - 1), (h - 1, 0), (h - 1, w - 1)]
    while stack:
        y, x = stack.pop()
        if not (0 <= y < h and 0 <= x < w):
            continue
        if visited[y, x] or not bg_mask[y, x]:
            continue
        visited[y, x] = True
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            stack.append((y + dy, x + dx))

    arr[:, :, 3] = np.where(visited, 0, arr[:, :, 3])
    return Image.fromarray(arr, 'RGBA')


def verify_png(path):
    """ตรวจว่าไฟล์เป็น PNG จริง, กว้าง >= 500px, มุม 4 มุม alpha = 0"""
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
    os.makedirs(VEHICLES_DIR, exist_ok=True)
    results = []
    for code, filename, url, desc in TARGETS:
        print(f'\n===== {code} / {filename} =====')
        print(f'คำอธิบาย: {desc}')
        print(f'URL: {url}')
        try:
            img = download_image(url)
            print(f'  ดาวน์โหลดสำเร็จ: {img.size[0]}x{img.size[1]}px mode={img.mode}')
            
            # ตรวจสอบสีคอร์นก่อนประมวลผล
            arr = np.array(img.convert('RGBA'))
            h, w, _ = arr.shape
            corners = {
                'top-left': tuple(arr[0, 0, :4]),
                'top-right': tuple(arr[0, w-1, :4]),
                'bottom-left': tuple(arr[h-1, 0, :4]),
                'bottom-right': tuple(arr[h-1, w-1, :4]),
            }
            print(f'  สีคอร์นก่อนประมวลผล: {corners}')
            
            img = remove_white_bg(img)
            
            # ตรวจสอบสีคอร์นหลังประมวลผล
            arr2 = np.array(img)
            corners2 = {
                'top-left': tuple(arr2[0, 0, :4]),
                'top-right': tuple(arr2[0, w-1, :4]),
                'bottom-left': tuple(arr2[h-1, 0, :4]),
                'bottom-right': tuple(arr2[h-1, w-1, :4]),
            }
            print(f'  สีคอร์นหลังประมวลผล: {corners2}')
            
            out_path = os.path.join(VEHICLES_DIR, filename)
            img.save(out_path, 'PNG', optimize=True)
            size_kb = os.path.getsize(out_path) // 1024
            ok, msg = verify_png(out_path)
            print(f'  บันทึกแล้ว: {out_path} ({size_kb} KB) - {msg}')
            if ok:
                results.append((code, filename, 'OK', f'{msg}, src={url}'))
            else:
                print(f'  ไม่ผ่านเกณฑ์: {msg}')
                # ไม่ลบไฟล์เพื่อให้สามารถตรวจสอบได้
                results.append((code, filename, 'FAIL-verify', msg))
        except Exception as e:
            print(f'  ERROR: {e}')
            results.append((code, filename, 'FAIL-download', str(e)))

    print('\n========== สรุปผล ==========')
    for code, filename, status, detail in results:
        print(f'{code} | {filename} | {status} | {detail}')


if __name__ == '__main__':
    main()

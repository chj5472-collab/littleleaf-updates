from PIL import Image
import glob
ims=[Image.open(f).convert('RGB') for f in sorted(glob.glob('pv/*.png'))]
assert len(ims)==42
ims[0].save('Adventurer-Wardrobe.webp',save_all=True,append_images=ims[1:],duration=[240]*6+[135]*6+[155]*7+[135]*12+[145]*7+[155]*4,loop=0,quality=94,method=3)
print(Image.open('Adventurer-Wardrobe.webp').n_frames)

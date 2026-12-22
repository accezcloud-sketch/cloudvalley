"""Cloud Valley logo mark, drawn as SVG from measurements of the brand artwork.

Three wavy rings (10 waves each) around a cloud filled with a dot grid.
  python3 scripts/brand/logo.py   -> writes public/brand/cloud-valley-logo.svg and cloud-valley-mark.svg
One mark (owner decision). Header and footer: the mark alone, no box (cloud-valley-mark.svg). Square uses: the mark on the dark brand colour, svg(ring_scale=2.0,
bg="#2a211c", pad=80), square. The PNG and ICO files (public/brand/cloud-valley-logo.png,
src/app/icon.png, apple-icon.png, favicon.ico, public/og-default.png) are this same logo rendered
in a headless browser at each size.
"""
import math, json, sys
# Measured from the brand artwork (1200x1520, mark centre 599.5, 559.5): each ring is
# r(a) = r0 + amp*cos(10a - phase); inner, middle, outer. Image coordinates, y down.
fit=[[221.062, 8.494, 89.857], [261.74, 9.718, 21.203], [302.452, 10.199, -47.344]]
COLORS=["#d98f72","#a06e58","#7a5244"]   # inner, middle, outer ring
DOT="#df8c69"
def ring_path(r0,amp,ph,n=80):
    pts=[]
    for i in range(n):
        a=2*math.pi*i/n; r=r0+amp*math.cos(10*a-math.radians(ph))
        pts.append((r*math.cos(a),r*math.sin(a)))
    # closed Catmull-Rom -> cubic Bezier
    d=f"M{pts[0][0]:.1f} {pts[0][1]:.1f}"
    for i in range(n):
        p0,p1,p2,p3=pts[i-1],pts[i],pts[(i+1)%n],pts[(i+2)%n]
        c1=(p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6); c2=(p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6)
        d+=f"C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {p2[0]:.1f} {p2[1]:.1f}"
    return d+"Z"
def svg(stroke=6.2, dot_r=9.5, bg=None, size=None, pad=8, thick=False, solid=False, ring_scale=1.0):
    # coordinates relative to the mark centre (599.5, 559.5) of the source image
    R=320+pad; vb=f"{-R} {-R} {2*R} {2*R}"
    sw=stroke*ring_scale
    out=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}"'+(f' width="{size}" height="{size}"' if size else '')+' role="img" aria-label="Cloud Valley">']
    if bg: out.append(f'<rect x="{-R}" y="{-R}" width="{2*R}" height="{2*R}" rx="{R*0.22:.0f}" fill="{bg}"/>')
    # cloud: three lobes + body, flat bottom (image coords minus centre)
    cx,cy=599.5,559.5
    lobes=[(500,597,65),(580,549,89),(677,600,87)]
    body=(500,597,677-500,664-597)
    out.append('<defs><clipPath id="cv-cloud">'+''.join(f'<circle cx="{x-cx:.1f}" cy="{y-cy:.1f}" r="{r}"/>' for x,y,r in lobes)+f'<rect x="{body[0]-cx:.1f}" y="{body[1]-cy:.1f}" width="{body[2]}" height="{body[3]}"/></clipPath>'
               f'<clipPath id="cv-base"><rect x="-200" y="-200" width="400" height="{664-cy+200:.1f}"/></clipPath></defs>')
    dots=[]
    dr=dot_r*(1.25 if thick else 1)
    step=26*(1 if not thick else 1)
    for j in range(8):
        for k in range(-6,7):
            x=k*26.17; y=468.0+26.153*j-cy
            dots.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{dr}"/>')
    if solid:
        out.append(f'<g clip-path="url(#cv-base)"><g clip-path="url(#cv-cloud)"><rect x="-200" y="-200" width="400" height="400" fill="{DOT}"/></g></g>')
    else:
        out.append(f'<g clip-path="url(#cv-base)"><g clip-path="url(#cv-cloud)" fill="{DOT}">'+''.join(dots)+'</g></g>')
    for (r0,amp,ph),col in zip(fit,COLORS):
        out.append(f'<path d="{ring_path(r0,amp,ph)}" fill="none" stroke="{col}" stroke-width="{sw}" stroke-linejoin="round"/>')
    out.append('</svg>')
    return "".join(out)
if __name__=="__main__":
    import re
    logo=re.sub(r' rx="[^"]*"','',svg(ring_scale=2.0,bg="#2a211c",pad=80))
    open("public/brand/cloud-valley-logo.svg","w").write(logo)
    # The site header and footer use the mark alone, no box (owner decision 2026-12-22).
    open("public/brand/cloud-valley-mark.svg","w").write(svg(ring_scale=2.0,bg=None,pad=8))

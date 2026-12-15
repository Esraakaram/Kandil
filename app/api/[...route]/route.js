import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { dbService } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const jsonCached = (data, sMaxAge = 30) =>
  NextResponse.json(data, {
    headers: {
      'Cache-Control': `public, s-maxage=${sMaxAge}, stale-while-revalidate=${sMaxAge * 4}`
    }
  });

export async function GET(req, { params }) {
  try {
    const resolvedParams = await params;
    const pathParts = resolvedParams.route || [];
    const fullPath = pathParts.join('/').toLowerCase();
    const { searchParams } = new URL(req.url);

    // 0. Binary PDF Streaming Endpoint: /api/pdf/unit/[id] or /api/pdf/project/[id]
    if (pathParts.length === 3 && pathParts[0].toLowerCase() === 'pdf') {
      const entityType = pathParts[1].toLowerCase();
      const entityId = pathParts[2];
      const isDownload = searchParams.get('download') === '1';

      let pdfSource = '';
      if (entityType === 'unit') {
        const unit = await dbService.getUnitById(entityId);
        pdfSource = unit?.project?.pdfFile || unit?.pdfFile || '';
      } else if (entityType === 'project') {
        const project = await dbService.getProjectById(entityId);
        pdfSource = project?.pdfFile || '';
      }

      if (!pdfSource || pdfSource === 'pdf:attached') {
        return NextResponse.json({ message: 'PDF brochure not found' }, { status: 404 });
      }

      const disposition = isDownload
        ? `attachment; filename="kandil-${entityType}-${entityId}.pdf"`
        : `inline; filename="kandil-${entityType}-${entityId}.pdf"`;

      if (pdfSource.startsWith('data:')) {
        const base64Part = pdfSource.includes(',') ? pdfSource.split(',')[1] : pdfSource;
        const pdfBuffer = Buffer.from(base64Part, 'base64');
        return new NextResponse(pdfBuffer, {
          status: 200,
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': disposition,
            'Cache-Control': 'no-store'
          }
        });
      }

      if (pdfSource.startsWith('http://') || pdfSource.startsWith('https://')) {
        return NextResponse.redirect(pdfSource);
      }

      const cleanFileName = pdfSource.split('/').pop().split('?')[0];
      const localPath = path.join(process.cwd(), 'public', 'uploads', cleanFileName);
      if (fs.existsSync(localPath)) {
        const fileBuffer = await fs.promises.readFile(localPath);
        return new NextResponse(fileBuffer, {
          status: 200,
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': disposition,
            'Cache-Control': 'no-store'
          }
        });
      }

      return NextResponse.json({ message: 'PDF brochure file not found on server' }, { status: 404 });
    }

    // 0.5. Google Maps Short Link Resolver: /api/resolve-map?url=...
    if (fullPath === 'resolve-map') {
      const rawUrl = (searchParams.get('url') || '').trim();
      if (!rawUrl) {
        return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 });
      }
      try {
        const parsed = new URL(rawUrl);
        const allowedHosts = ['maps.app.goo.gl', 'goo.gl', 'www.google.com', 'google.com', 'maps.google.com'];
        if (!allowedHosts.some((h) => parsed.hostname === h || parsed.hostname.endsWith('.' + h))) {
          return NextResponse.json({ error: 'Unsupported map host' }, { status: 400 });
        }

        const extractCoords = (str) => {
          if (!str) return null;
          // 1. Exact pin marker (!3dLAT!4dLNG)
          const pinMatch = str.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
          if (pinMatch) return { lat: pinMatch[1], lng: pinMatch[2] };
          // 2. Query / ll params (?q=LAT,LNG or ?ll=LAT,LNG or center=LAT%2CLNG)
          const qMatch = str.match(/[?&](?:q|query|ll|center)=(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)/i);
          if (qMatch) return { lat: qMatch[1], lng: qMatch[2] };
          // 3. Viewport center (/@LAT,LNG)
          const atMatch = str.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
          if (atMatch) return { lat: atMatch[1], lng: atMatch[2] };
          return null;
        };

        // Check input URL directly first
        let coords = extractCoords(rawUrl);
        let finalUrl = rawUrl;

        if (!coords) {
          const resp = await fetch(rawUrl, {
            method: 'GET',
            redirect: 'follow',
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
          });
          finalUrl = resp.url || rawUrl;
          coords = extractCoords(finalUrl);

          if (!coords) {
            const html = await resp.text().catch(() => '');
            coords = extractCoords(html);
          }
        }

        if (coords) {
          return NextResponse.json({
            resolvedUrl: finalUrl,
            lat: coords.lat,
            lng: coords.lng,
            embedUrl: `https://maps.google.com/maps?q=loc:${coords.lat},${coords.lng}&hl=ar&z=16&output=embed`,
            externalUrl: rawUrl
          });
        }

        // Fallback to place name in resolved URL
        const placeMatch = finalUrl.match(/\/maps\/place\/([^/@?]+)/);
        if (placeMatch) {
          return NextResponse.json({
            resolvedUrl: finalUrl,
            embedUrl: `https://maps.google.com/maps?q=${placeMatch[1]}&hl=ar&z=16&output=embed`,
            externalUrl: rawUrl
          });
        }

        return NextResponse.json({ resolvedUrl: finalUrl, embedUrl: '', externalUrl: rawUrl });
      } catch (mapErr) {
        console.error('Resolve map error:', mapErr);
        return NextResponse.json({ error: 'Could not resolve map URL' }, { status: 400 });
      }
    }

    // 1. Cities & Areas
    if (fullPath === 'cities/getcitywitharea') {
      const data = await dbService.getCitiesWithArea();
      return jsonCached(data, 60);
    }
    if (fullPath === 'areas/allareas' || fullPath === 'areas/allavailableareas') {
      const data = await dbService.getAllAreas();
      return jsonCached(data, 60);
    }

    // 2. Projects
    if (fullPath === 'projects/getprojectswitharea') {
      const data = await dbService.getProjectsWithArea();
      return jsonCached(data, 30);
    }
    if (fullPath === 'admin/projects') {
      const data = await dbService.getAllFlatProjects();
      return NextResponse.json(data);
    }
    if (fullPath === 'projects/portfolio' || fullPath === 'units/paid') {
      const data = await dbService.getPortfolioProjects();
      return jsonCached(data, 30);
    }
    if (pathParts.length === 2 && pathParts[0].toLowerCase() === 'projects') {
      const project = await dbService.getProjectById(pathParts[1]);
      if (!project) return NextResponse.json({ message: 'Project not found' }, { status: 404 });
      return jsonCached(project, 20);
    }

    // 3. Units
    if (fullPath === 'units/count') {
      const count = await dbService.getUnitsCount();
      return jsonCached({ count }, 30);
    }
    if (pathParts.length === 3 && pathParts[0].toLowerCase() === 'units' && pathParts[1].toLowerCase() === 'byproject') {
      const data = await dbService.getUnitsByProject(pathParts[2]);
      return jsonCached(data, 20);
    }
    if (fullPath === 'units/getallunits') {
      if (searchParams.has('page')) {
        const paginated = await dbService.getPaginatedUnits({
          page: searchParams.get('page'),
          limit: searchParams.get('limit') || 9,
          status: searchParams.get('status'),
          area: searchParams.get('area'),
          rooms: searchParams.get('rooms'),
          bathrooms: searchParams.get('bathrooms'),
          maxPrice: searchParams.get('maxPrice'),
          search: searchParams.get('search'),
          sort: searchParams.get('sort')
        });
        return jsonCached(paginated, 15);
      }
      const data = await dbService.getAllUnits();
      return NextResponse.json(data);
    }
    if (fullPath === 'units/getunits') {
      const data = await dbService.getFeaturedUnits();
      return jsonCached(data, 30);
    }
    if (pathParts.length === 3 && pathParts[0].toLowerCase() === 'units' && pathParts[1].toLowerCase() === 'getdetailunits') {
      const unit = await dbService.getUnitById(pathParts[2]);
      if (!unit) return NextResponse.json({ message: 'Unit not found' }, { status: 404 });
      return jsonCached(unit, 20);
    }
    if (pathParts.length === 2 && pathParts[0].toLowerCase() === 'units') {
      const unit = await dbService.getUnitById(pathParts[1]);
      if (!unit) return NextResponse.json({ message: 'Unit not found' }, { status: 404 });
      return jsonCached(unit, 20);
    }

    // 4. Sliders & Covers
    if (fullPath === 'sliders') {
      const data = await dbService.getSliders();
      return jsonCached(data, 60);
    }
    if (fullPath === 'coverimage' || fullPath === 'coverimages') {
      const data = await dbService.getCoverImages();
      return jsonCached(data, 60);
    }

    // 5. Social Links
    if (fullPath === 'sociallinks' || fullPath === 'sociallink') {
      const data = await dbService.getSocialLinks();
      return jsonCached(data, 60);
    }

    // 6. Why Us
    if (fullPath === 'whyus') {
      const data = await dbService.getWhyUs();
      return NextResponse.json(data);
    }
    if (pathParts.length === 2 && pathParts[0].toLowerCase() === 'whyus') {
      const item = await dbService.getWhyUsById(pathParts[1]);
      if (!item) return NextResponse.json({ message: 'WhyUs item not found' }, { status: 404 });
      return NextResponse.json(item);
    }

    // 7. Media
    if (fullPath === 'mediacategory') {
      const data = await dbService.getMediaCategories();
      return NextResponse.json(data);
    }
    if (fullPath === 'media') {
      const categoryId = searchParams.get('categoryId');
      const data = await dbService.getMediaList(categoryId);
      return NextResponse.json(data);
    }
    if (pathParts.length === 2 && pathParts[0].toLowerCase() === 'media') {
      const item = await dbService.getMediaById(pathParts[1]);
      if (!item) return NextResponse.json({ message: 'Media not found' }, { status: 404 });
      return NextResponse.json(item);
    }

    // 8. Finishing
    if (fullPath === 'finishcategory') {
      const data = await dbService.getFinishCategories();
      return NextResponse.json(data);
    }
    if (pathParts.length === 2 && pathParts[0].toLowerCase() === 'finishcategory') {
      const item = await dbService.getFinishCategoryById(pathParts[1]);
      if (!item) return NextResponse.json({ message: 'Category not found' }, { status: 404 });
      return NextResponse.json(item);
    }

    // 9. Commercial Projects
    if (fullPath === 'comprojects') {
      const data = await dbService.getCommercialProjects();
      return NextResponse.json(data);
    }
    if (pathParts.length === 2 && pathParts[0].toLowerCase() === 'comprojects') {
      const item = await dbService.getCommercialProjectById(pathParts[1]);
      if (!item) return NextResponse.json({ message: 'Commercial project not found' }, { status: 404 });
      return NextResponse.json(item);
    }

    // 10. Contact
    if (fullPath === 'contact') {
      const data = await dbService.getContacts();
      return NextResponse.json(data);
    }

    // 11. Landing Page
    if (fullPath === 'landingpage') {
      const data = await dbService.getLandingPage();
      return NextResponse.json(data);
    }

    return NextResponse.json({ error: 'Endpoint not found', path: fullPath }, { status: 404 });
  } catch (error) {
    console.error('API GET Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req, { params }) {
  try {
    const resolvedParams = await params;
    const pathParts = resolvedParams.route || [];
    const fullPath = pathParts.join('/').toLowerCase();
    const body = await req.json().catch(() => ({}));

    // Admin CRUD
    if (fullPath === 'admin/projects') {
      const created = await dbService.addProject(body);
      return NextResponse.json(created, { status: 201 });
    }
    if (fullPath === 'admin/units') {
      const created = await dbService.addUnit(body);
      return NextResponse.json(created, { status: 201 });
    }
    if (fullPath === 'admin/sliders') {
      const created = await dbService.addSlider(body);
      return NextResponse.json(created, { status: 201 });
    }
    if (fullPath === 'admin/media') {
      const created = await dbService.addMedia(body);
      return NextResponse.json(created, { status: 201 });
    }
    if (fullPath === 'admin/finishcategories') {
      const created = await dbService.addFinishCategory(body);
      return NextResponse.json(created, { status: 201 });
    }
    if (fullPath === 'admin/comprojects') {
      const created = await dbService.addCommercialProject(body);
      return NextResponse.json(created, { status: 201 });
    }
    if (fullPath === 'admin/cities') {
      const created = await dbService.addCity(body);
      return NextResponse.json(created, { status: 201 });
    }
    if (fullPath === 'admin/areas') {
      const created = await dbService.addArea(body);
      return NextResponse.json(created, { status: 201 });
    }
    if (fullPath === 'admin/mediacategories') {
      const created = await dbService.addMediaCategory(body);
      return NextResponse.json(created, { status: 201 });
    }
    if (fullPath === 'admin/whyus') {
      const created = await dbService.addWhyUs(body);
      return NextResponse.json(created, { status: 201 });
    }
    if (fullPath === 'admin/landingpage' || fullPath === 'landingpage') {
      const updated = await dbService.updateLandingPage(body);
      return NextResponse.json(updated);
    }

    // Contact
    if (fullPath === 'contact') {
      if (!body.name || !body.phone) {
        return NextResponse.json({ error: 'Name and phone are required' }, { status: 400 });
      }
      const created = await dbService.addContact(body);
      return NextResponse.json({ success: true, message: 'تم إرسال رسالتك بنجاح', data: created }, { status: 201 });
    }

    // Auth Login
    if (fullPath === 'usersauth/login') {
      const auth = await dbService.login(body.username || body.userName, body.password);
      if (!auth) {
        return NextResponse.json({ message: 'اسم المستخدم أو كلمة المرور غير صحيحة' }, { status: 401 });
      }
      return NextResponse.json(auth);
    }

    return NextResponse.json({ error: 'Endpoint not found', path: fullPath }, { status: 404 });
  } catch (error) {
    console.error('API POST Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req, { params }) {
  try {
    const resolvedParams = await params;
    const pathParts = resolvedParams.route || [];
    const body = await req.json().catch(() => ({}));

    if (pathParts.length >= 2 && pathParts[0].toLowerCase() === 'admin') {
      const resource = pathParts[1].toLowerCase();
      const id = pathParts[2];

      if (resource === 'sociallinks' || resource === 'sociallink') {
        const links = await dbService.updateSocialLinks(body);
        return NextResponse.json({ success: true, socialLinks: links });
      }
      if (resource === 'landingpage') {
        const updated = await dbService.updateLandingPage(body);
        return NextResponse.json(updated);
      }
      if (resource === 'projects' && id) {
        const updated = await dbService.updateProject(id, body);
        return NextResponse.json(updated);
      }
      if (resource === 'units' && id) {
        const updated = await dbService.updateUnit(id, body);
        return NextResponse.json(updated);
      }
      if (resource === 'sliders' && id) {
        const updated = await dbService.updateSlider(id, body);
        return NextResponse.json(updated);
      }
      if (resource === 'media' && id) {
        const updated = await dbService.updateMedia(id, body);
        return NextResponse.json(updated);
      }
      if (resource === 'finishcategories' && id) {
        const updated = await dbService.updateFinishCategory(id, body);
        return NextResponse.json(updated);
      }
      if (resource === 'comprojects' && id) {
        const updated = await dbService.updateCommercialProject(id, body);
        return NextResponse.json(updated);
      }
      if (resource === 'cities' && id) {
        const updated = await dbService.updateCity(id, body);
        return NextResponse.json(updated);
      }
      if (resource === 'areas' && id) {
        const updated = await dbService.updateArea(id, body);
        return NextResponse.json(updated);
      }
      if ((resource === 'coverimages' || resource === 'coverimage') && id) {
        const updated = await dbService.updateCoverImage(id, body);
        return NextResponse.json(updated);
      }
      if (resource === 'whyus' && id) {
        const updated = await dbService.updateWhyUs(id, body);
        return NextResponse.json(updated);
      }
      if (resource === 'mediacategories' && id) {
        const updated = await dbService.updateMediaCategory(id, body);
        return NextResponse.json(updated);
      }
    }

    return NextResponse.json({ error: 'Endpoint not found' }, { status: 404 });
  } catch (error) {
    console.error('API PUT Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req, { params }) {
  try {
    const resolvedParams = await params;
    const pathParts = resolvedParams.route || [];
    const body = await req.json().catch(() => ({}));

    if (pathParts.length === 2 && pathParts[0].toLowerCase() === 'contact') {
      const updated = await dbService.updateContact(pathParts[1], body);
      return NextResponse.json(updated);
    }

    return NextResponse.json({ error: 'Endpoint not found' }, { status: 404 });
  } catch (error) {
    console.error('API PATCH Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req, { params }) {
  try {
    const resolvedParams = await params;
    const pathParts = resolvedParams.route || [];

    if (pathParts.length === 2 && pathParts[0].toLowerCase() === 'contact') {
      const success = await dbService.deleteContact(pathParts[1]);
      return NextResponse.json({ success });
    }

    if (pathParts.length === 3 && pathParts[0].toLowerCase() === 'admin') {
      const resource = pathParts[1].toLowerCase();
      const id = pathParts[2];

      if (resource === 'projects') {
        const success = await dbService.deleteProject(id);
        return NextResponse.json({ success });
      }
      if (resource === 'units') {
        const success = await dbService.deleteUnit(id);
        return NextResponse.json({ success });
      }
      if (resource === 'sliders') {
        const success = await dbService.deleteSlider(id);
        return NextResponse.json({ success });
      }
      if (resource === 'media') {
        const success = await dbService.deleteMedia(id);
        return NextResponse.json({ success });
      }
      if (resource === 'finishcategories') {
        const success = await dbService.deleteFinishCategory(id);
        return NextResponse.json({ success });
      }
      if (resource === 'comprojects') {
        const success = await dbService.deleteCommercialProject(id);
        return NextResponse.json({ success });
      }
      if (resource === 'cities') {
        const success = await dbService.deleteCity(id);
        return NextResponse.json({ success });
      }
      if (resource === 'areas') {
        const success = await dbService.deleteArea(id);
        return NextResponse.json({ success });
      }
      if (resource === 'mediacategories') {
        const success = await dbService.deleteMediaCategory(id);
        return NextResponse.json({ success });
      }
      if (resource === 'whyus') {
        const success = await dbService.deleteWhyUs(id);
        return NextResponse.json({ success });
      }
    }

    return NextResponse.json({ error: 'Endpoint not found' }, { status: 404 });
  } catch (error) {
    console.error('API DELETE Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}

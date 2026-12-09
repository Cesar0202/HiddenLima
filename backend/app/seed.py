from datetime import datetime, timezone
from sqlalchemy.orm import Session

from app.modules.categories.models import Category
from app.modules.districts.models import District
from app.modules.places.models import Place, PlaceImage

LIMA_DISTRICTS = [
    ("Ancón", "ancon", -11.7736, -77.1767),
    ("Ate", "ate", -12.0264, -76.9186),
    ("Barranco", "barranco", -12.1492, -77.0219),
    ("Breña", "brena", -12.0575, -77.0531),
    ("Carabayllo", "carabayllo", -11.8892, -77.0264),
    ("Chaclacayo", "chaclacayo", -11.9764, -76.7689),
    ("Chorrillos", "chorrillos", -12.1706, -77.0169),
    ("Cieneguilla", "cieneguilla", -12.1156, -76.8156),
    ("Comas", "comas", -11.9333, -77.0500),
    ("El Agustino", "el-agustino", -12.0472, -76.9994),
    ("Independencia", "independencia", -11.9900, -77.0542),
    ("Jesús María", "jesus-maria", -12.0725, -77.0439),
    ("La Molina", "la-molina", -12.0786, -76.9419),
    ("La Victoria", "la-victoria", -12.0653, -77.0189),
    ("Lima", "lima-cercado", -12.0464, -77.0428),
    ("Lince", "lince", -12.0833, -77.0333),
    ("Los Olivos", "los-olivos", -11.9917, -77.0708),
    ("Lurigancho-Chosica", "lurigancho-chosica", -11.9361, -76.6975),
    ("Lurín", "lurin", -12.2739, -76.8697),
    ("Magdalena del Mar", "magdalena-del-mar", -12.0906, -77.0694),
    ("Miraflores", "miraflores", -12.1111, -77.0317),
    ("Pachacámac", "pachacamac", -12.2300, -76.8583),
    ("Pucusana", "pucusana", -12.4814, -76.7986),
    ("Pueblo Libre", "pueblo-libre", -12.0783, -77.0622),
    ("Puente Piedra", "puente-piedra", -11.8667, -77.0769),
    ("Punta Hermosa", "punta-hermosa", -12.3333, -76.8244),
    ("Punta Negra", "punta-negra", -12.3653, -76.7964),
    ("Rímac", "rimac", -12.0358, -77.0289),
    ("San Bartolo", "san-bartolo", -12.3886, -76.7803),
    ("San Borja", "san-borja", -12.0947, -77.0014),
    ("San Isidro", "san-isidro", -12.0978, -77.0347),
    ("San Juan de Lurigancho", "san-juan-de-lurigancho", -12.0000, -77.0000),
    ("San Juan de Miraflores", "san-juan-de-miraflores", -12.1631, -76.9636),
    ("San Luis", "san-luis", -12.0750, -76.9958),
    ("San Martín de Porres", "san-martin-de-porres", -12.0167, -77.0833),
    ("San Miguel", "san-miguel", -12.0772, -77.0928),
    ("Santa Anita", "santa-anita", -12.0439, -76.9708),
    ("Santa María del Mar", "santa-maria-del-mar", -12.4044, -76.7744),
    ("Santa Rosa", "santa-rosa", -11.7967, -77.1731),
    ("Santiago de Surco", "santiago-de-surco", -12.1453, -76.9917),
    ("Surquillo", "surquillo", -12.1128, -77.0175),
    ("Villa El Salvador", "villa-el-salvador", -12.2133, -76.9375),
    ("Villa María del Triunfo", "villa-maria-del-triunfo", -12.1628, -76.9436),
]

CATEGORIES = [
    ("Cultura e historia", "cultura-e-historia", "landmark", 1),
    ("Gastronomía", "gastronomia", "utensils", 2),
    ("Naturaleza", "naturaleza", "trees", 3),
    ("Arte urbano", "arte-urbano", "palette", 4),
    ("Miradores", "miradores", "eye", 5),
    ("Cafeterías", "cafeterias", "coffee", 6),
    ("Arquitectura", "arquitectura", "building-2", 7),
    ("Fotografía", "fotografia", "camera", 8),
    ("Experiencias", "experiencias", "sparkles", 9),
]

INITIAL_PLACES = [
    {
        "name": "Bajada de Baños",
        "slug": "bajada-de-banos",
        "description": "Sendero empedrado tradicional que conecta el corazón bohemio de Barranco con el litoral, rodeado de casonas republicanas, buganvillas y murales.",
        "history": "Antiguo camino de pescadores hacia las playas de Barranco, hoy eje cultural y peatonal.",
        "category_slug": "arte-urbano",
        "district_slug": "barranco",
        "address": "Bajada de Baños, Barranco, Lima",
        "latitude": -12.1494,
        "longitude": -77.0231,
        "price_level": 0,
        "estimated_price_text": "Ingreso libre",
        "is_featured": True,
        "is_hidden_gem": False,
        "is_weekend_pick": True,
        "provenance_source": "OpenStreetMap / Wikidata",
        "image_url": "https://images.unsplash.com/photo-1587595431973-160d0d94add1?auto=format&fit=crop&w=1000&q=80",
    },
    {
        "name": "Parque El Olivar",
        "slug": "parque-el-olivar",
        "description": "Bosque urbano histórico con más de 1,600 olivos centenarios en medio de San Isidro, ideal para caminatas tranquilas y fotografía.",
        "history": "Declarado Monumento Nacional en 1959; conserva olivos plantados desde la época virreinal.",
        "category_slug": "naturaleza",
        "district_slug": "san-isidro",
        "address": "Calle La República s/n, San Isidro, Lima",
        "latitude": -12.1008,
        "longitude": -77.0347,
        "price_level": 0,
        "estimated_price_text": "Ingreso libre",
        "is_featured": True,
        "is_hidden_gem": False,
        "is_weekend_pick": True,
        "provenance_source": "OpenStreetMap / Wikidata",
        "image_url": "https://images.unsplash.com/photo-1518173946687-a4c8892bbd9f?auto=format&fit=crop&w=1000&q=80",
    },
    {
        "name": "Huaca Pucllana",
        "slug": "huaca-pucllana",
        "description": "Complejo arqueológico preincaico de adobe en Miraflores, perteneciente a la cultura Lima (200–700 d.C.).",
        "history": "Centro ceremonial y administrativo construido con millones de adobitos hechos a mano.",
        "category_slug": "cultura-e-historia",
        "district_slug": "miraflores",
        "address": "Calle General Borgoño cdra. 8, Miraflores",
        "latitude": -12.1112,
        "longitude": -77.0334,
        "price_level": 1,
        "estimated_price_text": "Entrada general ~S/ 15",
        "is_featured": True,
        "is_hidden_gem": False,
        "is_weekend_pick": True,
        "provenance_source": "OpenStreetMap / Wikidata",
        "image_url": "https://images.unsplash.com/photo-1526392060635-9d6019884377?auto=format&fit=crop&w=1000&q=80",
    },
    {
        "name": "Casa de Aliaga",
        "slug": "casa-de-aliaga",
        "description": "Casona virreinal habitada por la misma familia desde 1535, una joya arquitectónica oculta a pasos de la Plaza Mayor.",
        "history": "Considerada la mansión más antigua de América habitada continuamente.",
        "category_slug": "arquitectura",
        "district_slug": "lima-cercado",
        "address": "Jirón de la Unión 224, Cercado de Lima",
        "latitude": -12.0449,
        "longitude": -77.0315,
        "price_level": 2,
        "estimated_price_text": "Reserva previa",
        "is_featured": False,
        "is_hidden_gem": True,
        "is_weekend_pick": False,
        "provenance_source": "Wikidata / Investigación editorial",
        "image_url": "https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1000&q=80",
    },
    {
        "name": "Mirador del Cerro San Cristóbal",
        "slug": "mirador-cerro-san-cristobal",
        "description": "Mirador panorámico a más de 400 metros sobre el nivel del mar con vista de 360 grados de Lima Metropolitana.",
        "history": "Punto emblemático del Rímac desde la época colonial.",
        "category_slug": "miradores",
        "district_slug": "rimac",
        "address": "Cerro San Cristóbal, Rímac",
        "latitude": -12.0352,
        "longitude": -77.0181,
        "price_level": 1,
        "estimated_price_text": "Acceso económico",
        "is_featured": False,
        "is_hidden_gem": True,
        "is_weekend_pick": True,
        "provenance_source": "OpenStreetMap / Wikidata",
        "image_url": "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1000&q=80",
    },
    {
        "name": "Lomas de Lúcumo",
        "slug": "lomas-de-lucumo",
        "description": "Ecosistema de lomas costeras en Pachacámac que reverdece entre junio y octubre, con senderos, miradores y arte rupestre.",
        "history": "Área de conservación comunitaria gestionada por pobladores de Quebrada Verde.",
        "category_slug": "naturaleza",
        "district_slug": "pachacamac",
        "address": "Quebrada Verde, Pachacámac",
        "latitude": -12.2389,
        "longitude": -76.8542,
        "price_level": 1,
        "estimated_price_text": "Ingreso comunitario ~S/ 10",
        "is_featured": True,
        "is_hidden_gem": True,
        "is_weekend_pick": True,
        "provenance_source": "OpenStreetMap / Investigación editorial",
        "image_url": "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1000&q=80",
    },
    {
        "name": "Faro La Marina",
        "slug": "faro-la-marina",
        "description": "Faro icónico de hierro en el Malecón Cisneros, rodeado de parques y vistas directas al Océano Pacífico.",
        "history": "Construido en 1900 en Punta Coles y trasladado a Miraflores en 1973.",
        "category_slug": "fotografia",
        "district_slug": "miraflores",
        "address": "Malecón Cisneros, Miraflores",
        "latitude": -12.1228,
        "longitude": -77.0398,
        "price_level": 0,
        "estimated_price_text": "Ingreso libre",
        "is_featured": True,
        "is_hidden_gem": False,
        "is_weekend_pick": True,
        "provenance_source": "OpenStreetMap / Wikidata",
        "image_url": "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80",
    },
    {
        "name": "Museo Pedro de Osma",
        "slug": "museo-pedro-de-osma",
        "description": "Casona de estilo francés rodeada de jardines que alberga una de las colecciones de arte virreinal más importantes del Perú.",
        "history": "Residencia familiar de principios del siglo XX convertida en museo en 1988.",
        "category_slug": "cultura-e-historia",
        "district_slug": "barranco",
        "address": "Av. Pedro de Osma 421, Barranco",
        "latitude": -12.1536,
        "longitude": -77.0225,
        "price_level": 2,
        "estimated_price_text": "Entrada general ~S/ 20",
        "is_featured": False,
        "is_hidden_gem": True,
        "is_weekend_pick": True,
        "provenance_source": "Wikidata",
        "image_url": "https://images.unsplash.com/photo-1566127444979-b3d2b654e3d7?auto=format&fit=crop&w=1000&q=80",
    },
    {
        "name": "Callejón de los Suspiros",
        "slug": "callejon-de-los-suspiros",
        "description": "Rincón íntimo y fotogénico junto al Puente de los Suspiros, ideal para descubrir cafés independientes y galerías.",
        "history": "Parte del trazado tradicional de Barranco desde finales del siglo XIX.",
        "category_slug": "cafeterias",
        "district_slug": "barranco",
        "address": "Jr. Batalla de Junín, Barranco",
        "latitude": -12.1489,
        "longitude": -77.0222,
        "price_level": 1,
        "estimated_price_text": "Consumo en cafés locales",
        "is_featured": False,
        "is_hidden_gem": True,
        "is_weekend_pick": True,
        "provenance_source": "Investigación editorial",
        "image_url": "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1000&q=80",
    },
    {
        "name": "Mercado N° 1 de Surquillo",
        "slug": "mercado-n1-surquillo",
        "description": "Mercado tradicional emblemático donde conviven puestos de frutas amazónicas, ceviches al paso y cocina criolla.",
        "history": "Inaugurado en 1939, punto clave de la gastronomía cotidiana limeña.",
        "category_slug": "gastronomia",
        "district_slug": "surquillo",
        "address": "Jr. Narciso de la Colina cdra. 5, Surquillo",
        "latitude": -12.1178,
        "longitude": -77.0258,
        "price_level": 1,
        "estimated_price_text": "Platos desde S/ 15",
        "is_featured": True,
        "is_hidden_gem": False,
        "is_weekend_pick": True,
        "provenance_source": "OpenStreetMap / Investigación editorial",
        "image_url": "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1000&q=80",
    },
]


def seed_initial_data(db: Session) -> None:
    now = datetime.now(timezone.utc)

    district_map: dict[str, District] = {}
    for name, slug, lat, lng in LIMA_DISTRICTS:
        existing = db.query(District).filter(District.slug == slug).first()
        if not existing:
            existing = District(name=name, slug=slug, latitude=lat, longitude=lng)
            db.add(existing)
            db.flush()
        district_map[slug] = existing

    category_map: dict[str, Category] = {}
    for name, slug, icon, order in CATEGORIES:
        existing = db.query(Category).filter(Category.slug == slug).first()
        if not existing:
            existing = Category(name=name, slug=slug, icon_name=icon, sort_order=order)
            db.add(existing)
            db.flush()
        category_map[slug] = existing

    for item in INITIAL_PLACES:
        existing_place = db.query(Place).filter(Place.slug == item["slug"]).first()
        if existing_place:
            # Update cover image if needed
            if existing_place.images:
                existing_place.images[0].url = item["image_url"]
            continue
        place = Place(
            name=item["name"],
            slug=item["slug"],
            description=item["description"],
            history=item["history"],
            category_id=category_map[item["category_slug"]].id,
            district_id=district_map[item["district_slug"]].id,
            address=item["address"],
            latitude=item["latitude"],
            longitude=item["longitude"],
            price_level=item["price_level"],
            estimated_price_text=item["estimated_price_text"],
            is_featured=item["is_featured"],
            is_hidden_gem=item["is_hidden_gem"],
            is_weekend_pick=item["is_weekend_pick"],
            status="published",
            verification_status="verified",
            provenance_source=item["provenance_source"],
            verified_at=now,
        )
        db.add(place)
        db.flush()
        db.add(
            PlaceImage(
                place_id=place.id,
                url=item["image_url"],
                caption=item["name"],
                attribution="Unsplash",
                is_cover=True,
                sort_order=0,
            )
        )

    db.commit()

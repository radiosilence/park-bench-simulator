[out:json][timeout:60][bbox:51.4425,-0.0235,51.4585,-0.0115];
(
 nwr[leisure];
 nwr[landuse~"grass|village_green|flowerbed|recreation_ground|greenfield|meadow|forest"];
 nwr[natural];
 nwr[barrier];
 nwr[amenity~"bench|waste_basket|bicycle_parking|clock|shelter|fountain|toilets"];
 nwr[highway=pedestrian]; way[highway=footway]; way[highway=cycleway]; way["area:highway"]; way[highway=path]; way[highway=steps];
 nwr[highway=bus_stop]; nwr[public_transport=platform];
 nwr[historic]; nwr[tourism~"artwork|information"]; nwr[man_made~"planter|street_cabinet|flagpole"]; node[highway=street_lamp]; nwr[advertising];
 way[highway~"trunk|primary|secondary|residential|tertiary|unclassified|service"];
);
out body geom;

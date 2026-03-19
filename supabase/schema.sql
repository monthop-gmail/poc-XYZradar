-- 🗺️ Supabase SQL Schema for Extensible Map Platform

-- 1. Create categories table (To define different Data Layers like 'fuel_pump', 'ev_station', 'flood')
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug VARCHAR(50) UNIQUE NOT NULL, -- e.g., 'fuel_pumps', 'floods'
  name VARCHAR(100) NOT NULL,       -- e.g., 'สถานีบริการน้ำมัน', 'จุดน้ำท่วม'
  icon_url TEXT,                    -- URL to the map marker icon
  -- 🧩 Form Engine: JSON Schema defining the report form for this layer
  form_schema JSONB DEFAULT '{}'::jsonb,
  -- 🔄 Workflow Engine: Default workflow config for this layer
  workflow_config JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Create locations/POIs table (The core table storing all points)
CREATE TABLE locations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category_id UUID REFERENCES categories(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  
  -- 🌟 The magic is here: JSONB stores custom attributes for ANY use case
  -- Ex (Pump): {"diesel_status": "out", "gasoline_status": "available"}
  -- Ex (Flood): {"water_level_cm": 30, "is_passable": false}
  properties JSONB DEFAULT '{}'::jsonb,
  
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- Nullable if allowing anonymous reports
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for fast Geographical or Category lookups
CREATE INDEX idx_locations_category ON locations(category_id);
CREATE INDEX idx_locations_properties ON locations USING GIN (properties);

-- 3. Create reports/updates table (For user-generated crowdsourced updates)
CREATE TABLE user_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  
  -- The state they are reporting
  reported_properties JSONB NOT NULL, 
  
  -- Admin status (pending, approved, rejected)
  status VARCHAR(20) DEFAULT 'pending',
  -- 🔄 Workflow Engine: Serialized state machine snapshot (JSONB)
  workflow_state JSONB DEFAULT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Example Insert:
-- INSERT INTO categories (slug, name) VALUES ('fuel_pumps', 'ปั๊มน้ำมัน');

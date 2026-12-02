// 자동 생성 파일 — tools_gen_unity_layout.mjs가 web/3d/layout3d.js에서 만든다. 손으로 고치지 말 것.
namespace Miryong
{
    public static class MiryongLayout
    {
        public const float WallH = 2.400f;
        public static readonly (string id, string name, float x0, float x1, float z0, float z1, string wall)[] Rooms = {
            ("living", "거실", 0.000f, 6.500f, 0.000f, 4.500f, "#f3e8d6"),
            ("kitchen", "부엌", 6.500f, 12.000f, 0.000f, 4.500f, "#e8ecdd"),
            ("entrance", "현관 · 복도", 4.600f, 12.000f, 4.500f, 6.500f, "#efe5d6"),
            ("bedroom", "안방", 0.000f, 4.600f, 4.500f, 9.000f, "#f4e5df"),
            ("smallroom", "작은방", 4.600f, 9.000f, 6.500f, 9.000f, "#e3eaf0"),
        };
        // 벽 선분 a→b, 구멍 목록(시작, 끝, 종류 0=통로 1=창(0.9~2.2) 2=문 3=작은 창(1.0~2.0))
        public static readonly (float ax, float az, float bx, float bz, float[] holes)[] Walls = {
            (0.000f, 0.000f, 12.000f, 0.000f, new float[] { 0.900f, 5.500f, 1.000f }),
            (0.000f, 0.000f, 0.000f, 9.000f, new float[] {  }),
            (12.000f, 0.000f, 12.000f, 9.000f, new float[] { 5.000f, 6.000f, 2.000f }),
            (0.000f, 9.000f, 12.000f, 9.000f, new float[] { 1.200f, 2.600f, 3.000f }),
            (0.000f, 4.500f, 4.600f, 4.500f, new float[] { 3.400f, 4.350f, 0.000f }),
            (6.500f, 4.500f, 12.000f, 4.500f, new float[] { 0.700f, 2.200f, 0.000f }),
            (4.600f, 4.500f, 4.600f, 9.000f, new float[] {  }),
            (4.600f, 6.500f, 12.000f, 6.500f, new float[] { 0.600f, 1.500f, 0.000f }),
            (9.000f, 6.500f, 9.000f, 9.000f, new float[] {  }),
            (6.500f, 0.000f, 6.500f, 0.900f, new float[] {  }),
        };
        public class Surf { public string id, name; public float[] r; public float y; public int level; public string[] tags; }
        public class Furn { public string model; public float x, z, yaw; public float[] obstacle; public Surf[] surf; public string hideKey, hideName, hideOnSurf, hideInspect; public bool lamp, bowl; }
        public static readonly Furn[] Furniture = {
            new Furn { model = "tv_cabinet", x = 0.320f, z = 2.200f, yaw = 1.571f, obstacle = new float[] { 0.800f, 0.260f }, lamp = false, bowl = false,
                hideKey = null, hideName = null, hideOnSurf = null, hideInspect = null,
                surf = new Surf[] { new Surf { id = "tv_left", name = "TV장 왼쪽", r = new float[] { -0.780f, -0.420f, -0.220f, 0.220f }, y = 0.470f, level = 1, tags = new string[] {  } }, new Surf { id = "tv_right", name = "TV장 오른쪽", r = new float[] { 0.420f, 0.780f, -0.220f, 0.220f }, y = 0.470f, level = 1, tags = new string[] {  } } } },
            new Furn { model = "sofa", x = 3.950f, z = 2.200f, yaw = -1.571f, obstacle = new float[] { 0.950f, 0.430f }, lamp = false, bowl = false,
                hideKey = null, hideName = null, hideOnSurf = null, hideInspect = null,
                surf = new Surf[] { new Surf { id = "sofa_seat", name = "소파", r = new float[] { -0.800f, 0.800f, -0.120f, 0.380f }, y = 0.490f, level = 1, tags = new string[] { "soft", "sun:sofa", "seat:sofa" } }, new Surf { id = "sofa_back", name = "소파 등받이", r = new float[] { -0.750f, 0.750f, -0.430f, -0.260f }, y = 0.930f, level = 2, tags = new string[] { "soft" } } } },
            new Furn { model = "bookshelf", x = 1.000f, z = 4.200f, yaw = 3.142f, obstacle = new float[] { 0.480f, 0.250f }, lamp = false, bowl = false,
                hideKey = null, hideName = null, hideOnSurf = null, hideInspect = null,
                surf = new Surf[] { new Surf { id = "shelf_top", name = "책장 꼭대기", r = new float[] { -0.460f, 0.460f, -0.240f, 0.240f }, y = 1.800f, level = 3, tags = new string[] { "inspect:photo" } } } },
            new Furn { model = "cat_tower", x = 2.300f, z = 3.950f, yaw = 3.142f, obstacle = new float[] { 0.400f, 0.400f }, lamp = false, bowl = false,
                hideKey = null, hideName = null, hideOnSurf = null, hideInspect = null,
                surf = new Surf[] { new Surf { id = "tower_base", name = "캣타워 집 지붕", r = new float[] { -0.220f, 0.250f, -0.220f, 0.250f }, y = 0.460f, level = 1, tags = new string[] { "soft" } }, new Surf { id = "tower_right", name = "캣타워 오른쪽 판", r = new float[] { 0.120f, 0.550f, -0.220f, 0.220f }, y = 0.790f, level = 2, tags = new string[] { "soft" } }, new Surf { id = "tower_left", name = "캣타워 왼쪽 판", r = new float[] { -0.560f, -0.140f, -0.220f, 0.220f }, y = 1.070f, level = 2, tags = new string[] { "soft" } }, new Surf { id = "tower_top", name = "캣타워 꼭대기", r = new float[] { -0.260f, 0.200f, -0.220f, 0.200f }, y = 1.490f, level = 3, tags = new string[] { "soft" } } } },
            new Furn { model = "floor_cushion", x = 3.000f, z = 1.050f, yaw = 0.000f, obstacle = null, lamp = false, bowl = false,
                hideKey = null, hideName = null, hideOnSurf = null, hideInspect = null,
                surf = new Surf[] { new Surf { id = "cushion", name = "분홍 쿠션", r = new float[] { -0.270f, 0.270f, -0.270f, 0.270f }, y = 0.230f, level = 1, tags = new string[] { "soft", "sun:window" } } } },
            new Furn { model = "cardboard_box", x = 5.550f, z = 3.700f, yaw = -0.400f, obstacle = new float[] { 0.250f, 0.260f }, lamp = false, bowl = false,
                hideKey = "box", hideName = "택배 상자 속", hideOnSurf = null, hideInspect = "parcel",
                surf = new Surf[] {  } },
            new Furn { model = "floor_lamp", x = 0.350f, z = 0.400f, yaw = 0.000f, obstacle = new float[] { 0.150f, 0.150f }, lamp = true, bowl = false,
                hideKey = null, hideName = null, hideOnSurf = null, hideInspect = null,
                surf = new Surf[] {  } },
            new Furn { model = "plant", x = 6.050f, z = 0.450f, yaw = 0.000f, obstacle = new float[] { 0.250f, 0.250f }, lamp = false, bowl = false,
                hideKey = null, hideName = null, hideOnSurf = null, hideInspect = null,
                surf = new Surf[] {  } },
            new Furn { model = "kitchen_counter", x = 8.400f, z = 0.420f, yaw = 0.000f, obstacle = new float[] { 1.000f, 0.420f }, lamp = false, bowl = false,
                hideKey = null, hideName = null, hideOnSurf = null, hideInspect = null,
                surf = new Surf[] { new Surf { id = "counter", name = "조리대", r = new float[] { -0.980f, 0.980f, -0.380f, 0.380f }, y = 0.820f, level = 2, tags = new string[] {  } } } },
            new Furn { model = "fridge", x = 10.400f, z = 0.420f, yaw = 0.000f, obstacle = new float[] { 0.500f, 0.400f }, lamp = false, bowl = false,
                hideKey = null, hideName = null, hideOnSurf = null, hideInspect = null,
                surf = new Surf[] { new Surf { id = "fridge_top", name = "냉장고 위", r = new float[] { -0.480f, 0.480f, -0.360f, 0.360f }, y = 1.800f, level = 3, tags = new string[] { "inspect:dust" } } } },
            new Furn { model = "dining_table", x = 9.000f, z = 2.750f, yaw = 0.000f, obstacle = new float[] { 0.660f, 0.500f }, lamp = false, bowl = false,
                hideKey = null, hideName = null, hideOnSurf = null, hideInspect = null,
                surf = new Surf[] { new Surf { id = "table", name = "식탁", r = new float[] { -0.680f, 0.680f, -0.500f, 0.500f }, y = 0.790f, level = 2, tags = new string[] {  } } } },
            new Furn { model = "dining_chair", x = 8.600f, z = 3.550f, yaw = 3.142f, obstacle = new float[] { 0.240f, 0.250f }, lamp = false, bowl = false,
                hideKey = null, hideName = null, hideOnSurf = null, hideInspect = null,
                surf = new Surf[] { new Surf { id = "chair1", name = "식탁 의자", r = new float[] { -0.220f, 0.220f, -0.100f, 0.250f }, y = 0.520f, level = 1, tags = new string[] { "soft" } } } },
            new Furn { model = "dining_chair", x = 9.400f, z = 1.950f, yaw = 0.000f, obstacle = new float[] { 0.240f, 0.250f }, lamp = false, bowl = false,
                hideKey = null, hideName = null, hideOnSurf = null, hideInspect = null,
                surf = new Surf[] { new Surf { id = "chair2", name = "식탁 의자", r = new float[] { -0.220f, 0.220f, -0.100f, 0.250f }, y = 0.520f, level = 1, tags = new string[] { "soft" } } } },
            new Furn { model = "food_bowl", x = 7.000f, z = 1.100f, yaw = 0.000f, obstacle = null, lamp = false, bowl = true,
                hideKey = null, hideName = null, hideOnSurf = null, hideInspect = null,
                surf = new Surf[] {  } },
            new Furn { model = "plant", x = 11.550f, z = 4.000f, yaw = 0.000f, obstacle = new float[] { 0.250f, 0.250f }, lamp = false, bowl = false,
                hideKey = null, hideName = null, hideOnSurf = null, hideInspect = null,
                surf = new Surf[] {  } },
            new Furn { model = "shoe_cabinet", x = 11.000f, z = 6.200f, yaw = 3.142f, obstacle = new float[] { 0.500f, 0.280f }, lamp = false, bowl = false,
                hideKey = null, hideName = null, hideOnSurf = null, hideInspect = null,
                surf = new Surf[] { new Surf { id = "shoe_top", name = "신발장 위", r = new float[] { -0.480f, 0.480f, -0.270f, 0.270f }, y = 0.920f, level = 2, tags = new string[] {  } } } },
            new Furn { model = "bed", x = 2.050f, z = 7.950f, yaw = 3.142f, obstacle = new float[] { 1.000f, 1.020f }, lamp = false, bowl = false,
                hideKey = "blanket", hideName = "이불 속", hideOnSurf = "bed", hideInspect = null,
                surf = new Surf[] { new Surf { id = "bed", name = "침대", r = new float[] { -0.950f, 0.950f, -0.700f, 0.980f }, y = 0.700f, level = 1, tags = new string[] { "soft", "sun:bed", "seat:bed" } } } },
            new Furn { model = "vanity", x = 0.320f, z = 6.400f, yaw = 1.571f, obstacle = new float[] { 0.400f, 0.270f }, lamp = false, bowl = false,
                hideKey = null, hideName = null, hideOnSurf = null, hideInspect = null,
                surf = new Surf[] { new Surf { id = "vanity", name = "화장대", r = new float[] { -0.380f, 0.380f, -0.220f, 0.240f }, y = 0.630f, level = 2, tags = new string[] { "inspect:mirror" } } } },
            new Furn { model = "wardrobe", x = 0.400f, z = 5.150f, yaw = 1.571f, obstacle = new float[] { 0.530f, 0.380f }, lamp = false, bowl = false,
                hideKey = null, hideName = null, hideOnSurf = null, hideInspect = null,
                surf = new Surf[] { new Surf { id = "wardrobe", name = "옷장 위", r = new float[] { -0.500f, 0.500f, -0.350f, 0.350f }, y = 1.950f, level = 3, tags = new string[] { "inspect:oldbox" } } } },
            new Furn { model = "laundry_basket", x = 4.150f, z = 5.000f, yaw = 0.000f, obstacle = new float[] { 0.220f, 0.220f }, lamp = false, bowl = false,
                hideKey = "basket", hideName = "빨래 바구니 속", hideOnSurf = null, hideInspect = null,
                surf = new Surf[] { new Surf { id = "basket", name = "빨래 바구니 뚜껑", r = new float[] { -0.180f, 0.180f, -0.180f, 0.180f }, y = 0.430f, level = 1, tags = new string[] {  } } } },
            new Furn { model = "cat_bed", x = 3.000f, z = 5.250f, yaw = 0.000f, obstacle = null, lamp = false, bowl = false,
                hideKey = null, hideName = null, hideOnSurf = null, hideInspect = null,
                surf = new Surf[] { new Surf { id = "catbed", name = "고양이 방석", r = new float[] { -0.250f, 0.250f, -0.250f, 0.250f }, y = 0.140f, level = 1, tags = new string[] { "soft" } } } },
            new Furn { model = "floor_lamp", x = 4.250f, z = 8.600f, yaw = 0.000f, obstacle = new float[] { 0.150f, 0.150f }, lamp = true, bowl = false,
                hideKey = null, hideName = null, hideOnSurf = null, hideInspect = null,
                surf = new Surf[] {  } },
            new Furn { model = "desk", x = 6.800f, z = 8.550f, yaw = 3.142f, obstacle = new float[] { 0.600f, 0.430f }, lamp = false, bowl = false,
                hideKey = null, hideName = null, hideOnSurf = null, hideInspect = null,
                surf = new Surf[] { new Surf { id = "desk", name = "책상", r = new float[] { -0.580f, 0.580f, -0.400f, 0.400f }, y = 0.770f, level = 2, tags = new string[] { "sun:desk", "laptop" } } } },
            new Furn { model = "desk_chair", x = 6.800f, z = 7.750f, yaw = 0.000f, obstacle = new float[] { 0.300f, 0.300f }, lamp = false, bowl = false,
                hideKey = null, hideName = null, hideOnSurf = null, hideInspect = null,
                surf = new Surf[] { new Surf { id = "deskchair", name = "책상 의자", r = new float[] { -0.220f, 0.220f, -0.200f, 0.220f }, y = 0.520f, level = 1, tags = new string[] { "soft", "seat:desk" } } } },
            new Furn { model = "plant", x = 5.050f, z = 8.550f, yaw = 0.000f, obstacle = new float[] { 0.250f, 0.250f }, lamp = false, bowl = false,
                hideKey = null, hideName = null, hideOnSurf = null, hideInspect = null,
                surf = new Surf[] {  } },
            new Furn { model = "floor_lamp", x = 8.600f, z = 6.900f, yaw = 0.000f, obstacle = new float[] { 0.150f, 0.150f }, lamp = true, bowl = false,
                hideKey = null, hideName = null, hideOnSurf = null, hideInspect = null,
                surf = new Surf[] {  } },
        };
        public static readonly (string id, string name, float x0, float x1, float z0, float z1, float y, int level, string[] tags, string kind)[] ExtraSurf = {
            ("sill", "거실 창틀", 1.000f, 5.400f, 0.020f, 0.320f, 0.900f, 2, new string[] { "window", "inspect:bird" }, "sill"),
            ("wallshelf", "벽 선반", 7.550f, 8.650f, 8.680f, 8.980f, 1.550f, 3, new string[] {  }, "shelf"),
            ("shoerack", "신발장 아랫단", 10.000f, 10.450f, 5.950f, 6.450f, 0.300f, 1, new string[] {  }, "rack"),
        };
        public static readonly (string kind, string key, string name, float x0, float x1, float z0, float z1, bool soft)[] Zones = {
            ("sun", "window", "", 1.000f, 5.400f, 0.350f, 1.450f, false),
            ("sun", "rug", "", 1.400f, 3.000f, 1.600f, 2.900f, true),
            ("hide", "curtain", "커튼 뒤", 5.450f, 5.950f, 0.000f, 0.450f, false),
            ("hide", "sofa", "소파 밑", 3.300f, 3.600f, 1.400f, 3.000f, false),
            ("bowl", "", "", 6.750f, 7.250f, 0.800f, 1.400f, false),
            ("inspect", "shoes", "", 11.200f, 11.950f, 4.900f, 6.000f, false),
        };
        public static readonly (string id, string surf, float ax, float az)[] Items = {
            ("remote", "tv_right", 0.620f, 0.050f),
            ("tissue", "table", 0.400f, 0.200f),
            ("cap", "counter", -0.600f, 0.150f),
            ("lipbalm", "vanity", -0.250f, 0.100f),
            ("hairtie", "vanity", 0.250f, 0.120f),
            ("socks", "bed", 0.500f, 0.700f),
            ("pen", "desk", 0.350f, 0.200f),
            ("keyring", "shoe_top", 0.300f, 0.100f),
        };
        public static readonly (string loc, float x, float z, float yaw, string pose, bool vanish)[] ButlerSpots = {
            ("bed", 2.050f, 6.750f, 3.142f, "sitBed", false),
            ("bath", 9.550f, 6.450f, 0.000f, "stand", true),
            ("kitchen", 8.400f, 1.150f, 3.142f, "stand", false),
            ("dress", 1.050f, 5.200f, -1.571f, "stand", false),
            ("door", 11.300f, 5.500f, -1.571f, "stand", false),
            ("away", 11.850f, 5.500f, 0.000f, "stand", true),
            ("sofa", 3.700f, 2.350f, -1.571f, "sit", false),
            ("desk", 6.800f, 7.700f, 0.000f, "sit", false),
        };
        public const float RugX0 = 1.300f, RugX1 = 3.100f, RugZ0 = 1.500f, RugZ1 = 3.000f;
        public const float StartX = 2.000f, StartZ = 7.600f, StartYaw = 3.142f;
        public const string StartSurf = "bed";
        public const float FrontDoorX = 11.850f, FrontDoorZ = 5.500f, BathDoorX = 9.550f, BathDoorZ = 6.450f;
    }
}

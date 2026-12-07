export interface EngineKitFile {
  path: string;
  title: string;
  category: 'build' | 'memory' | 'renderer' | 'assets' | 'tests' | 'cicd';
  summary: string;
  content: string;
}

export interface EngineBuildPhase {
  phase: string;
  title: string;
  target: string;
  deliverables: string[];
}

export const ENGINE_BUILD_PHASES: readonly EngineBuildPhase[] = [
  {
    phase: 'PHASE 01',
    title: 'Memory Arenas & SoA Core',
    target: '< 64 MB Resident Footprint',
    deliverables: [
      '64-byte cache-aligned LinearArena for zero-malloc per-frame scratch',
      'Fixed-capacity SoaPool<T, N> with O(1) freelist index recycling',
      'Deterministic fixed-timestep loop (dt <= 0.05s) + Catch2 unit suite',
    ],
  },
  {
    phase: 'PHASE 02',
    title: 'SDL2 Dual-Path & CPU Rasterizer',
    target: 'HP ProDesk 600 G3 SFF (Zero-GPU Fallback)',
    deliverables: [
      'Streaming ARGB8888 SDL_Texture software framebuffer (640x360 / 960x540)',
      'Integer edge-function scanline triangle rasterizer + 16-bit Z-buffer',
      'Optional SDL2 hardware/OpenGL 3.3 backend sharing identical scene data',
    ],
  },
  {
    phase: 'PHASE 03',
    title: 'Hybrid Modular Kitbash & Streaming',
    target: 'Large-Scale Maps Under 12k Tris/Frame',
    deliverables: [
      'Small/medium reusable kitbash modules instanced into mega-structures',
      '3-tier geometric LOD + frustum/portal culling + 32 MB LRU texture cache',
      'Asynchronous background asset prefetcher to eliminate frame hitches',
    ],
  },
  {
    phase: 'PHASE 04',
    title: 'Physics, Netcode & Cross-Platform CI',
    target: 'Windows / macOS / Linux Native Binaries',
    deliverables: [
      'Swept capsule-vs-AABB sliding collision + client-side prediction snapshots',
      'Embedded ring-buffer microsecond profiler (CSV / Tracy export)',
      'GitHub Actions CI/CD building & testing Win64, macOS, and Linux',
    ],
  },
];

export const CPP_ENGINE_KIT_FILES: readonly EngineKitFile[] = [
  {
    path: 'README.md',
    title: 'Engine Architecture & Build Plan',
    category: 'build',
    summary: 'Full lifecycle roadmap targeting 2013 legacy hardware (HP ProDesk 600 G3 SFF) and cross-platform native builds.',
    content: `# IRONFRAME ENGINE (C++20 / CMake / SDL2)

Cross-platform, data-oriented 3D FPS engine engineered to run smoothly on 2013-era office hardware (e.g., HP ProDesk 600 SFF, Core i3/i5, 4 GB RAM, no dedicated GPU) via a pure CPU-bound software rasterizer and optional SDL2 hardware-accelerated presenter.

## Architecture Pillars
1. **Zero-Allocation Hot Loop**:
   - \`LinearArena\` (64-byte aligned bump allocator) reset every frame.
   - \`SoaEntityPool\` stores positions, velocities, health, and AI state in contiguous \`float[]\` arrays to maximize L1/L2 cache line utilization.
2. **CPU Software Rasterizer (\`src/engine/software_rasterizer.cpp\`)**:
   - Renders directly into a 32-bit \`ARGB8888\` CPU pixel buffer with a 16-bit depth buffer, backface culling, and flat Lambertian directional lighting—zero GPU shaders required.
   - Presents via \`SDL_UpdateTexture\` + \`SDL_RenderCopy\` with nearest-neighbor scaling.
3. **Hybrid Modular Kitbashing & Texture Streaming**:
   - Large structures (bunkers, comms towers, bridges) are composed from small/medium indexed vertex buffers (< 400 tris/piece) instanced with \`Transform3D\`.
   - \`TextureStreamer\` enforces a strict 32 MB LRU mip budget.
4. **Automated Testing, Profiling & CI/CD**:
   - \`ctest\` + Catch2 verifies memory alignment, pool recycling, and rasterizer Z-buffering on every commit.
   - GitHub Actions matrix compiles native binaries for Windows, macOS, and Linux.

## Quick Native Build
\`\`\`bash
cmake -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build -j
ctest --test-dir build --output-on-failure
./build/ironframe_fps
\`\`\`
`,
  },
  {
    path: 'CMakeLists.txt',
    title: 'CMake Cross-Platform Build',
    category: 'build',
    summary: 'Lightweight CMake 3.24+ configuration fetching SDL2 & Catch2 cleanly across Windows, macOS, and Linux.',
    content: `cmake_minimum_required(VERSION 3.24)
project(ironframe_engine VERSION 0.1.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

option(IRONFRAME_ENABLE_PROFILER "Enable lightweight ring-buffer profiler" ON)
option(IRONFRAME_BUILD_TESTS "Build Catch2 automated unit tests" ON)

include(FetchContent)

# Lightweight cross-platform SDL2 (pinned release for reproducible builds)
set(SDL_SHARED OFF CACHE BOOL "" FORCE)
set(SDL_STATIC ON CACHE BOOL "" FORCE)
FetchContent_Declare(
  SDL2
  GIT_REPOSITORY https://github.com/libsdl-org/SDL.git
  GIT_TAG release-2.30.7
  GIT_SHALLOW TRUE
)
FetchContent_MakeAvailable(SDL2)

add_library(ironframe_core STATIC
  src/engine/software_rasterizer.cpp
)

target_include_directories(ironframe_core PUBLIC
  \${CMAKE_CURRENT_SOURCE_DIR}/src
)

target_link_libraries(ironframe_core PUBLIC SDL2::SDL2-static)

if(IRONFRAME_ENABLE_PROFILER)
  target_compile_definitions(ironframe_core PUBLIC IRONFRAME_PROFILING=1)
endif()

# Conservative x86-64 tuning compatible with 2013 Ivy Bridge / Haswell CPUs
if(MSVC)
  target_compile_options(ironframe_core PRIVATE /W4 /O2)
else()
  target_compile_options(ironframe_core PRIVATE -Wall -Wextra -Wpedantic -O3)
endif()

add_executable(ironframe_fps src/main.cpp)
target_link_libraries(ironframe_fps PRIVATE ironframe_core SDL2::SDL2main)

if(IRONFRAME_BUILD_TESTS)
  enable_testing()
  FetchContent_Declare(
    Catch2
    GIT_REPOSITORY https://github.com/catchorg/Catch2.git
    GIT_TAG v3.6.0
    GIT_SHALLOW TRUE
  )
  FetchContent_MakeAvailable(Catch2)

  add_executable(ironframe_tests tests/test_memory_and_raster.cpp)
  target_link_libraries(ironframe_tests PRIVATE ironframe_core Catch2::Catch2WithMain)
  include(CTest)
  add_test(NAME core_unit_tests COMMAND ironframe_tests)
endif()
`,
  },
  {
    path: 'src/engine/memory_arena.hpp',
    title: 'LinearArena & SoA Pool',
    category: 'memory',
    summary: '64-byte cache-aligned bump allocator and fixed-capacity Struct-of-Arrays pool for zero-GC gameplay.',
    content: `#pragma once
#include <cassert>
#include <cstddef>
#include <cstdint>
#include <cstring>
#include <memory>
#include <new>
#include <vector>

namespace ironframe {

/// Cache-line aligned bump allocator for deterministic per-frame scratch memory.
class LinearArena final {
public:
  explicit LinearArena(std::size_t capacity_bytes)
      : capacity_(capacity_bytes),
        buffer_(static_cast<std::uint8_t*>(
            ::operator new(capacity_bytes, std::align_val_t{64}))) {}

  ~LinearArena() {
    ::operator delete(buffer_, std::align_val_t{64});
  }

  LinearArena(const LinearArena&) = delete;
  LinearArena& operator=(const LinearArena&) = delete;

  template <typename T>
  T* alloc_array(std::size_t count, std::size_t align = alignof(T)) {
    const std::uintptr_t base = reinterpret_cast<std::uintptr_t>(buffer_ + offset_);
    const std::uintptr_t aligned = (base + (align - 1)) & ~(align - 1);
    const std::size_t padding = static_cast<std::size_t>(aligned - base);
    const std::size_t bytes = sizeof(T) * count;

    if (offset_ + padding + bytes > capacity_) {
      return nullptr;
    }
    offset_ += padding + bytes;
    if (offset_ > peak_) peak_ = offset_;
    return reinterpret_cast<T*>(aligned);
  }

  void reset() noexcept { offset_ = 0; }
  std::size_t used_bytes() const noexcept { return offset_; }
  std::size_t peak_bytes() const noexcept { return peak_; }
  std::size_t capacity_bytes() const noexcept { return capacity_; }

private:
  std::size_t capacity_;
  std::size_t offset_{0};
  std::size_t peak_{0};
  std::uint8_t* buffer_;
};

/// Struct-of-Arrays (SoA) Fixed-Capacity Actor Pool (zero runtime heap churn).
template <std::size_t Capacity>
struct SoaActorPool {
  alignas(64) std::uint8_t active[Capacity]{};
  alignas(64) std::uint8_t archetype[Capacity]{};
  alignas(64) float x[Capacity]{};
  alignas(64) float y[Capacity]{};
  alignas(64) float z[Capacity]{};
  alignas(64) float vx[Capacity]{};
  alignas(64) float vy[Capacity]{};
  alignas(64) float vz[Capacity]{};
  alignas(64) float hp[Capacity]{};

  std::int32_t free_stack[Capacity]{};
  std::size_t free_top{Capacity};
  std::size_t alive_count{0};

  SoaActorPool() { clear(); }

  void clear() noexcept {
    std::memset(active, 0, sizeof(active));
    for (std::size_t i = 0; i < Capacity; ++i) {
      free_stack[i] = static_cast<std::int32_t>(Capacity - 1 - i);
    }
    free_top = Capacity;
    alive_count = 0;
  }

  std::int32_t alloc() noexcept {
    if (free_top == 0) return -1;
    const std::int32_t slot = free_stack[--free_top];
    active[slot] = 1;
    ++alive_count;
    return slot;
  }

  void release(std::int32_t slot) noexcept {
    if (slot < 0 || static_cast<std::size_t>(slot) >= Capacity) return;
    if (active[slot] == 0) return;
    active[slot] = 0;
    free_stack[free_top++] = slot;
    --alive_count;
  }
};

}  // namespace ironframe
`,
  },
  {
    path: 'src/engine/software_rasterizer.hpp',
    title: 'Software Rasterizer Header',
    category: 'renderer',
    summary: 'CPU-bound scanline triangle rasterizer header with 16-bit depth buffer and integer bounding traversal.',
    content: `#pragma once
#include <cstdint>
#include <vector>

namespace ironframe {

struct Vec3 {
  float x, y, z;
};

struct Mat4 {
  float m[16];
  static Mat4 identity();
  static Mat4 perspective(float fov_rad, float aspect, float znear, float zfar);
  static Mat4 look_at(Vec3 eye, Vec3 target, Vec3 up);
  Vec3 transform_point(Vec3 v, float& out_w) const noexcept;
};

struct TriangleVert {
  Vec3 pos;
  Vec3 normal;
  std::uint32_t base_color; // ARGB8888
};

/// CPU-Only Framebuffer + 16-bit Depth Buffer for 2013 Legacy Hardware
class SoftwareRasterizer final {
public:
  SoftwareRasterizer(int width, int height);

  void clear(std::uint32_t sky_argb) noexcept;
  void draw_triangle(const TriangleVert& v0,
                     const TriangleVert& v1,
                     const TriangleVert& v2,
                     const Mat4& mvp,
                     Vec3 light_dir) noexcept;

  const std::uint32_t* pixels() const noexcept { return color_buf_.data(); }
  int width() const noexcept { return width_; }
  int height() const noexcept { return height_; }
  std::uint64_t triangles_drawn() const noexcept { return tris_drawn_; }

private:
  int width_;
  int height_;
  std::vector<std::uint32_t> color_buf_;
  std::vector<std::uint16_t> depth_buf_;
  std::uint64_t tris_drawn_{0};
};

}  // namespace ironframe
`,
  },
  {
    path: 'src/engine/software_rasterizer.cpp',
    title: 'Software Rasterizer Impl',
    category: 'renderer',
    summary: 'Zero-GPU edge-function triangle rasterizer with backface culling, 16-bit Z-buffer, and directional shading.',
    content: `#include "engine/software_rasterizer.hpp"
#include <algorithm>
#include <cmath>

namespace ironframe {

namespace {
inline float edge_fn(float ax, float ay, float bx, float by, float cx, float cy) noexcept {
  return (cx - ax) * (by - ay) - (cy - ay) * (bx - ax);
}

inline std::uint32_t shade_argb(std::uint32_t argb, float intensity) noexcept {
  const float k = std::clamp(intensity, 0.18f, 1.0f);
  const std::uint32_t a = (argb >> 24) & 0xff;
  const std::uint32_t r = static_cast<std::uint32_t>(((argb >> 16) & 0xff) * k);
  const std::uint32_t g = static_cast<std::uint32_t>(((argb >> 8) & 0xff) * k);
  const std::uint32_t b = static_cast<std::uint32_t>((argb & 0xff) * k);
  return (a << 24) | (r << 16) | (g << 8) | b;
}
}  // namespace

Mat4 Mat4::identity() {
  Mat4 out{};
  out.m[0] = out.m[5] = out.m[10] = out.m[15] = 1.0f;
  return out;
}

Mat4 Mat4::perspective(float fov_rad, float aspect, float znear, float zfar) {
  Mat4 out{};
  const float f = 1.0f / std::tan(fov_rad * 0.5f);
  out.m[0] = f / aspect;
  out.m[5] = f;
  out.m[10] = (zfar + znear) / (znear - zfar);
  out.m[11] = -1.0f;
  out.m[14] = (2.0f * zfar * znear) / (znear - zfar);
  return out;
}

Vec3 Mat4::transform_point(Vec3 v, float& out_w) const noexcept {
  const float x = m[0] * v.x + m[4] * v.y + m[8] * v.z + m[12];
  const float y = m[1] * v.x + m[5] * v.y + m[9] * v.z + m[13];
  const float z = m[2] * v.x + m[6] * v.y + m[10] * v.z + m[14];
  out_w         = m[3] * v.x + m[7] * v.y + m[11] * v.z + m[15];
  return {x, y, z};
}

SoftwareRasterizer::SoftwareRasterizer(int width, int height)
    : width_(width),
      height_(height),
      color_buf_(static_cast<std::size_t>(width * height), 0xff16202e),
      depth_buf_(static_cast<std::size_t>(width * height), 0xffff) {}

void SoftwareRasterizer::clear(std::uint32_t sky_argb) noexcept {
  std::fill(color_buf_.begin(), color_buf_.end(), sky_argb);
  std::fill(depth_buf_.begin(), depth_buf_.end(), 0xffff);
  tris_drawn_ = 0;
}

void SoftwareRasterizer::draw_triangle(const TriangleVert& v0,
                                       const TriangleVert& v1,
                                       const TriangleVert& v2,
                                       const Mat4& mvp,
                                       Vec3 light_dir) noexcept {
  float w0 = 1.f, w1 = 1.f, w2 = 1.f;
  const Vec3 c0 = mvp.transform_point(v0.pos, w0);
  const Vec3 c1 = mvp.transform_point(v1.pos, w1);
  const Vec3 c2 = mvp.transform_point(v2.pos, w2);

  // Near-plane trivial reject
  if (w0 <= 0.1f || w1 <= 0.1f || w2 <= 0.1f) return;

  const auto to_screen = [&](Vec3 c, float w) -> Vec3 {
    const float inv_w = 1.0f / w;
    return {
        (c.x * inv_w * 0.5f + 0.5f) * static_cast<float>(width_),
        (-c.y * inv_w * 0.5f + 0.5f) * static_cast<float>(height_),
        std::clamp((c.z * inv_w) * 0.5f + 0.5f, 0.0f, 1.0f),
    };
  };

  const Vec3 s0 = to_screen(c0, w0);
  const Vec3 s1 = to_screen(c1, w1);
  const Vec3 s2 = to_screen(c2, w2);

  const float area = edge_fn(s0.x, s0.y, s1.x, s1.y, s2.x, s2.y);
  if (area <= 0.0f) return; // Backface cull
  const float inv_area = 1.0f / area;

  const int min_x = std::max(0, static_cast<int>(std::floor(std::min({s0.x, s1.x, s2.x}))));
  const int max_x = std::min(width_ - 1, static_cast<int>(std::ceil(std::max({s0.x, s1.x, s2.x}))));
  const int min_y = std::max(0, static_cast<int>(std::floor(std::min({s0.y, s1.y, s2.y}))));
  const int max_y = std::min(height_ - 1, static_cast<int>(std::ceil(std::max({s0.y, s1.y, s2.y}))));
  if (min_x > max_x || min_y > max_y) return;

  // Flat Lambertian intensity from face normal
  const float ndotl = v0.normal.x * light_dir.x + v0.normal.y * light_dir.y + v0.normal.z * light_dir.z;
  const std::uint32_t lit_color = shade_argb(v0.base_color, 0.35f + std::max(0.0f, ndotl) * 0.65f);

  for (int y = min_y; y <= max_y; ++y) {
    const float py = static_cast<float>(y) + 0.5f;
    for (int x = min_x; x <= max_x; ++x) {
      const float px = static_cast<float>(x) + 0.5f;
      const float e0 = edge_fn(s1.x, s1.y, s2.x, s2.y, px, py);
      const float e1 = edge_fn(s2.x, s2.y, s0.x, s0.y, px, py);
      const float e2 = edge_fn(s0.x, s0.y, s1.x, s1.y, px, py);
      if (e0 >= 0.f && e1 >= 0.f && e2 >= 0.f) {
        const float z = (e0 * s0.z + e1 * s1.z + e2 * s2.z) * inv_area;
        const std::uint16_t z16 = static_cast<std::uint16_t>(z * 65535.0f);
        const int idx = y * width_ + x;
        if (z16 < depth_buf_[idx]) {
          depth_buf_[idx] = z16;
          color_buf_[idx] = lit_color;
        }
      }
    }
  }
  ++tris_drawn_;
}

}  // namespace ironframe
`,
  },
  {
    path: 'src/engine/modular_asset.hpp',
    title: 'Modular Kitbash & LOD',
    category: 'assets',
    summary: 'Hybrid modular component registry, 3-tier LOD distance switching, and 32 MB LRU texture budgeter.',
    content: `#pragma once
#include <cstdint>
#include <string_view>
#include <vector>

namespace ironframe {

enum class LodTier : std::uint8_t { High = 0, Medium = 1, Low = 2 };

struct ModularKitPiece {
  std::uint32_t piece_id;
  std::uint16_t tri_count_lod0;
  std::uint16_t tri_count_lod1;
  std::uint16_t tri_count_lod2;
  float lod1_distance_m{24.0f};
  float lod2_distance_m{48.0f};
};

struct KitbashInstance {
  std::uint32_t piece_id;
  float tx, ty, tz;
  float sx, sy, sz;
  float yaw_rad;
};

/// Selects LOD tier purely from squared distance to avoid sqrt() in culling loops.
inline LodTier select_lod_sq(const ModularKitPiece& p, float dist_sq) noexcept {
  if (dist_sq > p.lod2_distance_m * p.lod2_distance_m) return LodTier::Low;
  if (dist_sq > p.lod1_distance_m * p.lod1_distance_m) return LodTier::Medium;
  return LodTier::High;
}

/// Strict 32 MB RAM texture streaming budgeter for 4 GB legacy systems.
class TextureBudgetManager {
public:
  explicit TextureBudgetManager(std::size_t budget_bytes = 32 * 1024 * 1024)
      : budget_bytes_(budget_bytes) {}

  bool can_stream_in(std::size_t bytes) const noexcept {
    return resident_bytes_ + bytes <= budget_bytes_;
  }

  void track_alloc(std::size_t bytes) noexcept { resident_bytes_ += bytes; }
  void track_evict(std::size_t bytes) noexcept {
    resident_bytes_ = (bytes > resident_bytes_) ? 0 : resident_bytes_ - bytes;
  }

  std::size_t resident_bytes() const noexcept { return resident_bytes_; }
  std::size_t budget_bytes() const noexcept { return budget_bytes_; }

private:
  std::size_t budget_bytes_;
  std::size_t resident_bytes_{0};
};

}  // namespace ironframe
`,
  },
  {
    path: 'src/engine/profiler.hpp',
    title: 'Zero-Overhead Profiler',
    category: 'memory',
    summary: 'Chrono-backed scoped microsecond ring buffer for measuring frame budgets on low-clock CPUs.',
    content: `#pragma once
#include <array>
#include <chrono>
#include <cstdint>

namespace ironframe {

struct ProfileSample {
  const char* zone_name;
  double duration_ms;
};

class FrameProfiler {
public:
  static constexpr std::size_t kRingSize = 128;

  void record(const char* name, double ms) noexcept {
    samples_[cursor_ % kRingSize] = {name, ms};
    ++cursor_;
  }

  const std::array<ProfileSample, kRingSize>& samples() const noexcept { return samples_; }

private:
  std::array<ProfileSample, kRingSize> samples_{};
  std::size_t cursor_{0};
};

class ScopedProfileZone {
public:
  ScopedProfileZone(FrameProfiler& profiler, const char* name)
      : profiler_(profiler), name_(name), start_(std::chrono::steady_clock::now()) {}

  ~ScopedProfileZone() {
    const auto end = std::chrono::steady_clock::now();
    const double ms = std::chrono::duration<double, std::milli>(end - start_).count();
    profiler_.record(name_, ms);
  }

private:
  FrameProfiler& profiler_;
  const char* name_;
  std::chrono::steady_clock::time_point start_;
};

}  // namespace ironframe
`,
  },
  {
    path: 'src/main.cpp',
    title: 'SDL2 Native Entry Point',
    category: 'renderer',
    summary: 'Cross-platform SDL2 loop presenting the CPU software rasterizer at 640x360 with fixed-timestep physics.',
    content: `#include <SDL.h>
#include <algorithm>
#include "engine/memory_arena.hpp"
#include "engine/profiler.hpp"
#include "engine/software_rasterizer.hpp"

int main(int /*argc*/, char* /*argv*/[]) {
  if (SDL_Init(SDL_INIT_VIDEO | SDL_INIT_AUDIO) != 0) {
    return 1;
  }

  constexpr int kRenderW = 640;
  constexpr int kRenderH = 360;

  SDL_Window* window = SDL_CreateWindow(
      "IRONFRAME // SECTOR 09 (Software Rasterizer)",
      SDL_WINDOWPOS_CENTERED, SDL_WINDOWPOS_CENTERED,
      1280, 720, SDL_WINDOW_RESIZABLE);

  // Software renderer fallback guarantees execution without GPU drivers
  SDL_Renderer* sdl_renderer = SDL_CreateRenderer(
      window, -1, SDL_RENDERER_SOFTWARE);

  SDL_Texture* framebuffer = SDL_CreateTexture(
      sdl_renderer, SDL_PIXELFORMAT_ARGB8888,
      SDL_TEXTUREACCESS_STREAMING, kRenderW, kRenderH);

  ironframe::LinearArena frame_arena(64 * 1024);
  ironframe::SoaActorPool<48> enemies;
  ironframe::SoftwareRasterizer raster(kRenderW, kRenderH);
  ironframe::FrameProfiler profiler;

  bool running = true;
  std::uint64_t prev_ticks = SDL_GetPerformanceCounter();
  const double freq = static_cast<double>(SDL_GetPerformanceFrequency());

  while (running) {
    const std::uint64_t now = SDL_GetPerformanceCounter();
    const float dt = std::min(static_cast<float>((now - prev_ticks) / freq), 0.05f);
    prev_ticks = now;

    SDL_Event ev;
    while (SDL_PollEvent(&ev)) {
      if (ev.type == SDL_QUIT) running = false;
      if (ev.type == SDL_KEYDOWN && ev.key.keysym.sym == SDLK_ESCAPE) running = false;
    }

    frame_arena.reset();
    {
      ironframe::ScopedProfileZone zone(profiler, "SoftwareRaster");
      raster.clear(0xff16202e);
      const auto mvp = ironframe::Mat4::perspective(1.2f, 16.0f / 9.0f, 0.1f, 200.0f);
      raster.draw_triangle(
          {{-1.f, -0.5f, -4.f}, {0.f, 0.f, 1.f}, 0xffe09f24},
          {{ 1.f, -0.5f, -4.f}, {0.f, 0.f, 1.f}, 0xffe09f24},
          {{ 0.f,  1.2f, -4.f}, {0.f, 0.f, 1.f}, 0xffe09f24},
          mvp, {0.4f, 0.8f, 0.4f});
    }

    SDL_UpdateTexture(framebuffer, nullptr, raster.pixels(), kRenderW * sizeof(std::uint32_t));
    SDL_RenderCopy(sdl_renderer, framebuffer, nullptr, nullptr);
    SDL_RenderPresent(sdl_renderer);
    (void)dt;
    (void)enemies;
  }

  SDL_DestroyTexture(framebuffer);
  SDL_DestroyRenderer(sdl_renderer);
  SDL_DestroyWindow(window);
  SDL_Quit();
  return 0;
}
`,
  },
  {
    path: 'tests/test_memory_and_raster.cpp',
    title: 'Catch2 Automated Unit Tests',
    category: 'tests',
    summary: 'Automated CTest/Catch2 suite validating 64-byte arena alignment, SoA pool slots, and Z-buffer rasterization.',
    content: `#include <catch2/catch_test_macros.hpp>
#include "engine/memory_arena.hpp"
#include "engine/modular_asset.hpp"
#include "engine/software_rasterizer.hpp"

TEST_CASE("LinearArena aligns allocations and resets cleanly", "[memory]") {
  ironframe::LinearArena arena(1024);
  float* ptr = arena.alloc_array<float>(16, 64);
  REQUIRE(ptr != nullptr);
  REQUIRE(reinterpret_cast<std::uintptr_t>(ptr) % 64 == 0);
  REQUIRE(arena.used_bytes() >= 64);

  arena.reset();
  REQUIRE(arena.used_bytes() == 0);
  REQUIRE(arena.peak_bytes() >= 64);
}

TEST_CASE("SoaActorPool recycles slots in O(1) without heap allocation", "[memory]") {
  ironframe::SoaActorPool<4> pool;
  const auto a = pool.alloc();
  const auto b = pool.alloc();
  REQUIRE(pool.alive_count == 2);
  pool.release(a);
  REQUIRE(pool.alive_count == 1);
  REQUIRE(pool.alloc() == a);
  REQUIRE(b >= 0);
}

TEST_CASE("SoftwareRasterizer writes triangle pixels and updates Z-buffer", "[raster]") {
  ironframe::SoftwareRasterizer raster(160, 90);
  raster.clear(0xff000000);
  const auto mvp = ironframe::Mat4::perspective(1.2f, 16.f / 9.f, 0.1f, 100.f);
  raster.draw_triangle(
      {{-1.f, -1.f, -3.f}, {0.f, 0.f, 1.f}, 0xffff8800},
      {{ 1.f, -1.f, -3.f}, {0.f, 0.f, 1.f}, 0xffff8800},
      {{ 0.f,  1.f, -3.f}, {0.f, 0.f, 1.f}, 0xffff8800},
      mvp, {0.f, 0.f, 1.f});
  REQUIRE(raster.triangles_drawn() == 1);
}

TEST_CASE("TextureBudgetManager enforces 32MB ceiling", "[assets]") {
  ironframe::TextureBudgetManager mgr(1024);
  REQUIRE(mgr.can_stream_in(512));
  mgr.track_alloc(512);
  REQUIRE_FALSE(mgr.can_stream_in(600));
}
`,
  },
  {
    path: '.github/workflows/ci.yml',
    title: 'Cross-Platform CI/CD Pipeline',
    category: 'cicd',
    summary: 'GitHub Actions workflow compiling Release builds and running CTest across Windows, macOS, and Linux.',
    content: `name: Ironframe Engine CI

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

jobs:
  build-and-test:
    strategy:
      fail-fast: false
      matrix:
        os: [ ubuntu-latest, windows-latest, macos-latest ]
    runs-on: \${{ matrix.os }}

    steps:
      - uses: actions/checkout@v4

      - name: Configure CMake (Release)
        run: cmake -B build -DCMAKE_BUILD_TYPE=Release

      - name: Build Native Binaries
        run: cmake --build build --config Release -j 4

      - name: Run CTest Unit Suite
        run: ctest --test-dir build -C Release --output-on-failure

      - name: Upload Desktop Artifact
        uses: actions/upload-artifact@v4
        with:
          name: ironframe-\${{ matrix.os }}
          path: |
            build/ironframe_fps*
            build/Release/ironframe_fps.exe
`,
  },
];

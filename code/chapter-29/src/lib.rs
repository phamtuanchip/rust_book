//! Tien ich GPU dung chung cho chuong 29 va 31: khoi tao thiet bi, tao buffer, chay mot compute shader
//! va doc ket qua ve CPU. Moi ham deu dong bo (block) cho de doc; ung dung that co the dung async.

use wgpu::util::DeviceExt;

/// Thiet bi GPU + hang doi lenh.
pub struct Gpu {
    pub device: wgpu::Device,
    pub queue: wgpu::Queue,
    pub adapter_name: String,
}

impl Gpu {
    /// Chon GPU hieu nang cao nhat co san. Tra `None` neu may khong co adapter nao.
    pub fn new() -> Option<Gpu> {
        pollster::block_on(async {
            let instance = wgpu::Instance::default();
            let adapter = instance
                .request_adapter(&wgpu::RequestAdapterOptions {
                    power_preference: wgpu::PowerPreference::HighPerformance,
                    ..Default::default()
                })
                .await
                .ok()?;
            let adapter_name = adapter.get_info().name;
            let (device, queue) = adapter.request_device(&wgpu::DeviceDescriptor::default()).await.ok()?;
            Some(Gpu { device, queue, adapter_name })
        })
    }

    /// Tao storage buffer tren GPU va chep du lieu tu CPU len (host -> device).
    pub fn storage<T: bytemuck::Pod>(&self, label: &str, data: &[T], read_back: bool) -> wgpu::Buffer {
        let mut usage = wgpu::BufferUsages::STORAGE | wgpu::BufferUsages::COPY_DST;
        if read_back {
            usage |= wgpu::BufferUsages::COPY_SRC;
        }
        self.device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
            label: Some(label),
            contents: bytemuck::cast_slice(data),
            usage,
        })
    }

    /// Tao uniform buffer (tham so nho, chi doc trong shader).
    pub fn uniform<T: bytemuck::Pod>(&self, label: &str, value: &T) -> wgpu::Buffer {
        self.device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
            label: Some(label),
            contents: bytemuck::bytes_of(value),
            usage: wgpu::BufferUsages::UNIFORM,
        })
    }

    /// Bien dich WGSL thanh compute pipeline (layout tu suy ra tu shader).
    pub fn pipeline(&self, wgsl: &str, entry: &str) -> wgpu::ComputePipeline {
        let module = self.device.create_shader_module(wgpu::ShaderModuleDescriptor {
            label: Some(entry),
            source: wgpu::ShaderSource::Wgsl(wgsl.into()),
        });
        self.device.create_compute_pipeline(&wgpu::ComputePipelineDescriptor {
            label: Some(entry),
            layout: None,
            module: &module,
            entry_point: Some(entry),
            compilation_options: Default::default(),
            cache: None,
        })
    }

    /// Gan cac buffer vao binding 0, 1, 2... cua group 0 theo thu tu.
    pub fn bind(&self, pipeline: &wgpu::ComputePipeline, buffers: &[&wgpu::Buffer]) -> wgpu::BindGroup {
        let entries: Vec<wgpu::BindGroupEntry> = buffers
            .iter()
            .enumerate()
            .map(|(i, b)| wgpu::BindGroupEntry { binding: i as u32, resource: b.as_entire_binding() })
            .collect();
        self.device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: None,
            layout: &pipeline.get_bind_group_layout(0),
            entries: &entries,
        })
    }

    /// Doc mot buffer (co COPY_SRC) tu GPU ve CPU: chep sang buffer "staging" co the map, cho GPU xong roi doc.
    pub fn read<T: bytemuck::Pod>(&self, buffer: &wgpu::Buffer) -> Vec<T> {
        let size = buffer.size();
        let staging = self.device.create_buffer(&wgpu::BufferDescriptor {
            label: Some("staging"),
            size,
            usage: wgpu::BufferUsages::MAP_READ | wgpu::BufferUsages::COPY_DST,
            mapped_at_creation: false,
        });
        let mut encoder = self.device.create_command_encoder(&Default::default());
        encoder.copy_buffer_to_buffer(buffer, 0, &staging, 0, size);
        self.queue.submit([encoder.finish()]);

        let slice = staging.slice(..);
        slice.map_async(wgpu::MapMode::Read, |r| r.expect("map buffer that bai"));
        self.device.poll(wgpu::PollType::wait_indefinitely()).expect("GPU khong phan hoi");
        let view = slice.get_mapped_range().expect("doc buffer that bai");
        let data = bytemuck::cast_slice(&view).to_vec();
        drop(view); // phai tra view truoc khi unmap
        staging.unmap();
        data
    }

    /// Tron goi: bien dich shader, dispatch `workgroups` mot lan, doc `output` ve CPU.
    pub fn run<T: bytemuck::Pod>(
        &self,
        wgsl: &str,
        entry: &str,
        buffers: &[&wgpu::Buffer],
        workgroups: (u32, u32, u32),
        output: &wgpu::Buffer,
    ) -> Vec<T> {
        let pipeline = self.pipeline(wgsl, entry);
        let bind_group = self.bind(&pipeline, buffers);
        let mut encoder = self.device.create_command_encoder(&Default::default());
        {
            let mut pass = encoder.begin_compute_pass(&Default::default());
            pass.set_pipeline(&pipeline);
            pass.set_bind_group(0, &bind_group, &[]);
            pass.dispatch_workgroups(workgroups.0, workgroups.1, workgroups.2);
        }
        self.queue.submit([encoder.finish()]);
        self.read(output)
    }
}
